import type {
  JSONContent,
  MarkdownParseHelpers,
  MarkdownRendererHelpers,
  MarkdownToken,
  RenderContext,
} from '@tiptap/react';

// 목록의 마크다운 변환. Tiptap 기본 구현은 정규식으로 목록을 따로 읽어서
// 번호 목록 안의 코드가 저장할 때마다 밀리고, "a. 글자" 도 목록으로 바꾼다.
// 그래서 marked 가 읽은 결과(GFM 규칙)를 그대로 쓴다

type ListToken = MarkdownToken & { loose?: boolean };
type ItemToken = MarkdownToken & { task?: boolean; checked?: boolean };

const EMPTY_ITEM = '&nbsp;';

// 내용이 없는 `- [ ]` 는 GFM 에서 글자지만, 방금 만든 빈 항목이 글자로 바뀌지 않게 체크 항목으로 읽는다
const isEmptyTask = (item: ItemToken) => /^\[[ xX]\]\s*$/.test(item.text ?? '');

const isEmptyParagraph = (node?: JSONContent) =>
  node?.type === 'paragraph' && !node.content?.length;

const parseParagraph = (
  tokens: MarkdownToken[],
  helpers: MarkdownParseHelpers,
): JSONContent => {
  const content = helpers.parseInline(tokens);
  const isEmptyMarker =
    content.length === 1 && ['\u00a0', EMPTY_ITEM].includes(content[0].text!);
  return { type: 'paragraph', content: isEmptyMarker ? [] : content };
};

const parseItem = (
  item: ItemToken,
  isTask: boolean,
  helpers: MarkdownParseHelpers,
): JSONContent => {
  const tokens = isTask && isEmptyTask(item) ? [] : (item.tokens ?? []);
  const blocks = tokens.flatMap((token) => {
    if (token.type === 'space' || token.type === 'checkbox') return [];
    return token.type === 'text'
      ? [parseParagraph(token.tokens ?? [token], helpers)]
      : helpers.parseChildren([token]);
  });
  // 스키마에서 항목의 첫 블록은 항상 문단이다 (`- # 제목` 처럼 문단이 없는 항목)
  if (blocks[0]?.type !== 'paragraph') blocks.unshift({ type: 'paragraph' });

  if (item.task && !isTask) {
    // 번호 목록의 체크박스(1. [ ])는 지원하지 않아 글자로 남긴다
    const marker = { type: 'text', text: `[${item.checked ? 'x' : ' '}] ` };
    blocks[0] = {
      ...blocks[0],
      content: [marker, ...(blocks[0].content ?? [])],
    };
  }
  const checked = !!item.checked || /^\[x\]\s*$/i.test(item.text ?? '');
  return isTask
    ? { type: 'taskItem', attrs: { checked }, content: blocks }
    : { type: 'listItem', content: blocks };
};

/** 목록 하나를 읽는다. 일반 항목과 체크 항목이 섞여 있으면 종류가 바뀌는 곳에서 나눈다 */
export const parseList = (
  token: ListToken,
  helpers: MarkdownParseHelpers,
): JSONContent[] => {
  const lists: JSONContent[] = [];

  for (const item of (token.items ?? []) as ItemToken[]) {
    const isTask = !token.ordered && (!!item.task || isEmptyTask(item));
    let type = 'bulletList';
    if (token.ordered) type = 'orderedList';
    else if (isTask) type = 'taskList';

    if (lists.at(-1)?.type !== type) {
      const attrs: JSONContent['attrs'] = { loose: !!token.loose };
      if (token.ordered) attrs.start = token.start ?? 1;
      lists.push({ type, attrs, content: [] });
    }
    lists.at(-1)!.content!.push(parseItem(item, isTask, helpers));
  }
  return lists;
};

export const renderList = (
  node: JSONContent,
  helpers: MarkdownRendererHelpers,
) =>
  helpers.renderChildren(node.content ?? [], node.attrs?.loose ? '\n\n' : '\n');

// 문단 바로 다음 줄에 붙여 써도 문단에 섞이지 않는 블록
export const canFollowDirectly = ({ type, attrs }: JSONContent) =>
  ['bulletList', 'taskList', 'codeBlock', 'blockquote'].includes(type ?? '') ||
  (type === 'orderedList' && (attrs?.start ?? 1) === 1);

const getMarker = (node: JSONContent, context: RenderContext) => {
  if (context.parentType === 'orderedList') {
    return `${(context.meta?.parentAttrs?.start ?? 1) + context.index}. `;
  }
  return '- ' + (node.type === 'taskItem' ? taskMarker(node) : '');
};

const taskMarker = (node: JSONContent) =>
  node.attrs?.checked ? '[x] ' : '[ ] ';

export const renderListItem = (
  node: JSONContent,
  helpers: MarkdownRendererHelpers,
  context: RenderContext,
) => {
  const blocks = node.content ?? [];
  const marker = getMarker(node, context);
  const isLoose = !!context.meta?.parentAttrs?.loose;
  const skipsFirst = isEmptyParagraph(blocks[0]) && blocks.length > 1;

  let body = '';
  blocks.forEach((block, i) => {
    if (i === 0 && skipsFirst) return;
    const isFirst = i === (skipsFirst ? 1 : 0);
    if (!isFirst) body += !isLoose && canFollowDirectly(block) ? '\n' : '\n\n';
    body += helpers.renderChild?.(block, i) ?? helpers.renderChildren([block]);
  });
  // 안쪽 목록의 빈 항목은 기호만 남아 윗줄을 제목으로 만든다 (글자 아래의 '-')
  if (!body && context.level > 1) body = EMPTY_ITEM;

  // 이어지는 줄은 기호의 폭만큼 들여써야 같은 항목으로 읽힌다 (체크박스는 내용에 속한다)
  const indent = ' '.repeat(
    node.type === 'taskItem' ? '- '.length : marker.length,
  );
  return marker + body.replace(/\n(?=[^\n])/g, `\n${indent}`);
};
