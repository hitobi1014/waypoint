import type { JSONContent } from '@tiptap/react';
import type { MarkdownManager } from '@tiptap/markdown';
import {
  escapeText,
  findEscapeLevel,
  isBareLink,
  readsAsOtherBlock,
  type EscapeLevel,
  type TextEscape,
} from './escapeText';
import { canFollowDirectly } from './listMarkdown';

type Marked = MarkdownManager['instance'];

/** 마크다운으로 바꾸기 직전의 노드. 글자마다 어떻게 이스케이프할지 적어 둔다 */
export type PreparedNode = JSONContent & { escape?: TextEscape };

// 한 줄이어야 하는 곳. 줄바꿈이 있으면 문법이 깨진다
const SINGLE_LINE_PARENTS = ['heading', 'tableCell', 'tableHeader'];
const TASK_MARKER_REGEX = /^\[[ xX]\](?:\s|$)/;
const DELIMITER_REGEX = /[\\*_~=`[\]!<]/;

const isSingleLine = (node?: JSONContent) =>
  SINGLE_LINE_PARENTS.includes(node?.type ?? '');

const hasMark = (node: JSONContent | undefined, type: string) =>
  !!node?.marks?.some((mark) => mark.type === type);

const marksKey = (node: JSONContent) => JSON.stringify(node.marks ?? []);

/** 단순 줄바꿈 노드를 글자 '\n' 으로 되돌린다. 맨 앞뒤나 연달아 있는 줄바꿈은 문단을 나누므로 뺀다 */
const restoreLineBreaks = (nodes: JSONContent[], singleLine: boolean) => {
  const result: JSONContent[] = [];

  nodes.forEach((node, i) => {
    if (node.type !== 'hardBreak') return result.push(node);

    const previous = result.at(-1);
    const next = nodes[i + 1];
    const isAfterBreak =
      previous?.type === 'hardBreak' || previous?.text === '\n';
    if (!previous || !next || isAfterBreak) return;

    if (!singleLine && !node.attrs?.soft) return result.push(node);
    const isSameMark = marksKey(previous) === marksKey(next);
    result.push({
      type: 'text',
      text: singleLine ? ' ' : '\n',
      marks: isSameMark ? previous.marks : undefined,
    });
  });
  return result;
};

// 기호 바로 안쪽이 문장부호이고 바깥쪽이 글자면 서식으로 읽히지 않는 서식
const FLANKING_MARKS = ['bold', 'italic', 'strike'];
const LEADING_PUNCTUATION_REGEX = /^[\p{P}\p{S}]+/u;
const TRAILING_PUNCTUATION_REGEX = /[\p{P}\p{S}]+$/u;

/**
 * `**(강조)**는` 은 마크다운 규칙상 굵게가 되지 않고 별표가 그대로 보인다. 조사가 붙는 한국어에서 흔하다.
 * 끝의 문장부호를 서식 밖으로 빼서(`**(강조**)는`) 저장한다.
 */
const moveEdgePunctuation = (nodes: JSONContent[]): JSONContent[] =>
  nodes.flatMap((node, i) => {
    if (node.type !== 'text' || !node.text || !node.marks?.length)
      return [node];
    // 이웃이 서식 없는 글자로 맞닿을 때만 문제가 된다
    const neighborText = (neighbor?: JSONContent) =>
      neighbor?.marks?.length ? '' : (neighbor?.text ?? '');
    const isAfterWord = /[\p{L}\p{N}]$/u.test(neighborText(nodes[i - 1]));
    const isBeforeWord = /^[\p{L}\p{N}]/u.test(neighborText(nodes[i + 1]));
    if (!isAfterWord && !isBeforeWord) return [node];

    const marks = node.marks.filter(
      ({ type }) => !FLANKING_MARKS.includes(type),
    );
    if (marks.length === node.marks.length) return [node];
    // 코드는 항상 ` 로 끝나므로 나눌 수 없다. 코드 서식만 남긴다
    if (hasMark(node, 'code')) return [{ ...node, marks }];
    if (hasMark(node, 'link')) return [node]; // 링크가 바깥을 감싸 맞닿지 않는다

    let text = node.text;
    const lead = isAfterWord
      ? (LEADING_PUNCTUATION_REGEX.exec(text)?.[0] ?? '')
      : '';
    text = text.slice(lead.length);
    const trail = isBeforeWord
      ? (TRAILING_PUNCTUATION_REGEX.exec(text)?.[0] ?? '')
      : '';
    text = text.slice(0, text.length - trail.length);
    return [
      { ...node, text: lead, marks },
      { ...node, text },
      { ...node, text: trail, marks },
    ].filter((part) => part.text);
  });

/** 서식이 같은 이웃 글자를 합친다 */
const mergeTexts = (nodes: JSONContent[]) => {
  const result: JSONContent[] = [];
  for (const node of nodes) {
    const previous = result.at(-1);
    if (
      node.type === 'text' &&
      previous?.type === 'text' &&
      marksKey(previous) === marksKey(node)
    ) {
      previous.text = `${previous.text}${node.text}`;
    } else {
      result.push({ ...node });
    }
  }
  return result;
};

/** 문단 맨 앞의 공백을 뺀다. 마크다운에서는 무시되지만 목록에서는 들여쓰기 폭을 바꿔 구조가 깨진다 */
const trimStart = (nodes: JSONContent[]): JSONContent[] => {
  const [first, ...rest] = nodes;
  if (first?.type !== 'text' || hasMark(first, 'code')) return nodes;
  const text = first.text?.trimStart();
  return text ? [{ ...first, text }, ...rest] : trimStart(rest);
};

/** 주소를 그대로 쓴 링크는 [주소](주소) 가 아니라 주소만 저장한다 */
const unwrapBareLink = (
  marked: Marked,
  node: JSONContent,
  previous?: JSONContent,
  next?: JSONContent,
): PreparedNode => {
  const link = node.marks?.find((mark) => mark.type === 'link')?.attrs;
  if (node.type !== 'text' || !link || link.title) return node;
  // 영문이나 기호 바로 뒤의 주소는 링크로 읽히지 않을 수 있다
  if (/[A-Za-z0-9*_~[\]/\\]$/.test(previous?.text ?? '')) return node;

  const marks = node.marks?.filter((mark) => mark.type !== 'link') ?? [];
  const isMarkEnd = marksKey({ marks }) !== marksKey(next ?? {});
  const nextText = `${isMarkEnd && marks.length ? '**' : ''}${next?.text ?? ''}`;
  return isBareLink(marked, node.text ?? '', link.href, nextText)
    ? { ...node, marks, escape: { level: 0, lines: false, startsLine: false } }
    : node;
};

const prepareInline = (
  marked: Marked,
  nodes: JSONContent[],
  ancestors: JSONContent[],
): PreparedNode[] => {
  const [parent, grandparent, list] = ancestors;
  const singleLine = isSingleLine(parent) || isSingleLine(grandparent);
  const children = mergeTexts(
    moveEdgePunctuation(
      mergeTexts(restoreLineBreaks(trimStart(nodes), singleLine)),
    ),
  );

  const prepared = children.map((node, i) =>
    unwrapBareLink(marked, node, children[i - 1], children[i + 1]),
  );

  // 서식으로 나뉜 글자끼리도 짝을 이룰 수 있어(*a **b** c*) 문단 전체를 이어서 판단한다
  const isPlainText = (node: PreparedNode) =>
    node.type === 'text' && !node.escape && !hasMark(node, 'code');
  const joined = prepared
    .map((node) => {
      if (node.type === 'hardBreak') return '\n';
      return isPlainText(node) ? node.text : 'x';
    })
    .join('');

  let level = findEscapeLevel(marked, joined);
  const isParagraph = parent.type === 'paragraph' && !singleLine;
  const hasAnyMark = (...types: string[]) =>
    prepared.some((node) => types.some((type) => hasMark(node, type)));
  // 글자만 보면 평범하지만 주변 문법과 섞이면 다르게 읽히는 기호
  const isMisread =
    (list?.type === 'bulletList' && TASK_MARKER_REGEX.test(joined)) ||
    (joined.includes('`') && hasAnyMark('code')) ||
    (joined.includes('*') && hasAnyMark('bold', 'italic')) ||
    (joined.includes('~') && hasAnyMark('strike')) ||
    (joined.includes('=') && hasAnyMark('highlight'));
  if (level === 0 && isMisread) level = 1;
  const lines =
    isParagraph &&
    readsAsOtherBlock(
      marked,
      escapeText(joined, { level, lines: false, startsLine: true }),
    );

  return prepared.map((node, i) => {
    if (!isPlainText(node)) return node;
    const text = node.text ?? '';
    // 서식 기호와 맞닿은 기호는 붙어서 다르게 읽힐 수 있다
    const touchesDelimiter =
      (i > 0 && DELIMITER_REGEX.test(text[0])) ||
      (i < prepared.length - 1 && DELIMITER_REGEX.test(text.at(-1) ?? ''));
    const textLevel: EscapeLevel =
      level === 0 && touchesDelimiter && children.length > 1 ? 1 : level;
    const previous = prepared[i - 1];
    const startsLine =
      !previous ||
      previous.type === 'hardBreak' ||
      !!previous.text?.endsWith('\n');
    return { ...node, escape: { level: textLevel, lines, startsLine } };
  });
};

const isInline = (node: JSONContent) =>
  node.type === 'text' || node.type === 'hardBreak' || node.type === 'image';

/** 빈 줄이 필요한 블록이 하나라도 있으면 목록 전체의 간격이 벌어진 것으로 읽힌다 */
const needsLoose = (list: JSONContent) =>
  !!list.content?.some((item) =>
    item.content?.slice(1).some((block) => !canFollowDirectly(block)),
  );

/** 문서 전체를 훑어 글자마다 이스케이프 방법을 정한다. 코드 블록은 건드리지 않는다 */
export const prepareMarkdown = (
  marked: Marked,
  node: JSONContent,
  ancestors: JSONContent[] = [],
): PreparedNode => {
  if (!node.content?.length || node.type === 'codeBlock') return node;
  const path = [node, ...ancestors];
  const isList = ['bulletList', 'orderedList', 'taskList'].includes(
    node.type ?? '',
  );
  return {
    ...node,
    attrs:
      isList && needsLoose(node) ? { ...node.attrs, loose: true } : node.attrs,
    content: node.content.some(isInline)
      ? prepareInline(marked, node.content, path)
      : node.content.map((child) => prepareMarkdown(marked, child, path)),
  };
};
