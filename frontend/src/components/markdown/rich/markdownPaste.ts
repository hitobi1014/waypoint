import { Extension, type JSONContent } from '@tiptap/react';
import {
  Fragment,
  Node as ProseMirrorNode,
  Slice,
  type ResolvedPos,
} from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { parseMarkdown } from './markdownCodec';

const FORMATTED_SELECTOR =
  'a[href], b, strong, i, em, s, del, strike, mark, code, pre, blockquote, h1, h2, h3, h4, h5, h6, ul, ol, table, img, hr';
const FORMATTED_STYLE_REGEX =
  /font-weight:\s*(?:bold|[6-9]00)|font-style:\s*italic|line-through/i;
const MARKDOWN_MODES = ['markdown', 'mdx', 'plaintext', 'prompt'];

const hasAncestor = ($pos: ResolvedPos, names: string[]) => {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    if (names.includes($pos.node(depth).type.name)) return true;
  }
  return false;
};
const isInTable = ($pos: ResolvedPos) =>
  hasAncestor($pos, ['tableCell', 'tableHeader']);

const createSlice = (
  $context: ResolvedPos,
  content: JSONContent[],
  openStart: number,
  openEnd = openStart,
) => {
  const { schema } = $context.doc.type;
  const nodes = content.map((node) => ProseMirrorNode.fromJSON(schema, node));
  nodes.forEach((node) => node.check());
  return new Slice(Fragment.from(nodes), openStart, openEnd);
};

const isParagraph = (node?: JSONContent) => node?.type === 'paragraph';

/** 한 줄은 커서가 있는 문단에 이어 붙인다. 앞뒤 공백은 마크다운이 버리므로 따로 지킨다 */
const parseLine = (line: string): JSONContent[] => {
  const text = line.trim();
  const blocks = parseMarkdown(text).content ?? [];
  if (blocks.length !== 1 || !isParagraph(blocks[0])) return blocks;

  const before = line.slice(0, line.length - line.trimStart().length);
  const after = line.slice(line.trimEnd().length);
  const toText = (space: string) =>
    space ? [{ type: 'text', text: space }] : [];
  return [
    {
      type: 'paragraph',
      content: [
        ...toText(before),
        ...(blocks[0].content ?? []),
        ...toText(after),
      ],
    },
  ];
};

const parsePastedMarkdown = (text: string, $context: ResolvedPos) => {
  if (!text.trim()) return null;
  const source = text.replace(/\r\n?/g, '\n');

  if (isInTable($context)) {
    // 셀은 한 줄이라 줄을 이어 붙이고, 목록이나 제목은 글자로 둔다
    const line = source.trim().replace(/\s*\n\s*/g, ' ');
    const [block, ...rest] = parseLine(line);
    const cell =
      isParagraph(block) && !rest.length
        ? block
        : { type: 'paragraph', content: [{ type: 'text', text: line }] };
    return createSlice($context, [cell], 1);
  }

  const lines = source.replace(/^\n+|\n+$/g, '');
  const blocks = lines.includes('\n')
    ? (parseMarkdown(lines).content ?? [])
    : parseLine(lines);

  // 목록 항목 안에 같은 종류의 목록을 붙이면 안쪽 목록이 아니라 이어지는 항목이 되게 한다
  const listType = blocks.length === 1 ? (blocks[0].type ?? '') : '';
  const currentList = $context.depth >= 3 ? $context.node(-2).type.name : '';
  if (listType.endsWith('List') && listType === currentList) {
    return createSlice($context, blocks, 3);
  }
  // 앞뒤가 문단이면 커서가 있는 줄에 이어 붙인다
  return createSlice(
    $context,
    blocks,
    isParagraph(blocks[0]) ? 1 : 0,
    isParagraph(blocks.at(-1)) ? 1 : 0,
  );
};

/** 해석하지 않고 글자 그대로 (Cmd/Ctrl + Shift + V). 빈 줄은 문단, 줄바꿈은 문단 안 줄바꿈으로 옮긴다 */
const parsePlainText = (text: string, $context: ResolvedPos) => {
  const source = text.replace(/\r\n?/g, '\n');
  const paragraphs = isInTable($context)
    ? [source.trim().replace(/\s*\n\s*/g, ' ')]
    : source.split(/\n{2,}/);

  return createSlice(
    $context,
    paragraphs.map((paragraph) => ({
      type: 'paragraph',
      content: paragraph
        .split('\n')
        .flatMap((line, i) => [
          ...(i > 0 ? [{ type: 'hardBreak', attrs: { soft: true } }] : []),
          ...(line ? [{ type: 'text', text: line }] : []),
        ]),
    })),
    1,
  );
};

const getVSCodeMode = (data: DataTransfer): string | null => {
  try {
    return JSON.parse(data.getData('vscode-editor-data')).mode ?? null;
  } catch {
    return null; // VS Code 에서 복사한 것이 아니다
  }
};

/** HTML 이 함께 왔지만 색만 입힌 글자라서 글자 쪽을 마크다운으로 읽어야 하는지 */
const isMarkdownSource = (data: DataTransfer, html: string) => {
  if (html.includes('data-pm-slice')) return false; // 편집기 안에서 복사
  const mode = getVSCodeMode(data);
  if (mode) return MARKDOWN_MODES.includes(mode);

  const { body } = new DOMParser().parseFromString(html, 'text/html');
  // JetBrains IDE: 글꼴과 배경색을 지정한 <pre> 하나에 <span>, <br> 만 들어 있다
  const root = body.firstElementChild;
  const style = root?.getAttribute('style') ?? '';
  if (
    body.childElementCount === 1 &&
    root?.tagName === 'PRE' &&
    /background-color/.test(style) &&
    /font-family/.test(style) &&
    !/orphans|-webkit-/.test(style) && // 브라우저가 웹페이지에서 복사하며 붙인 스타일
    !root.querySelector('*:not(span, br)')
  ) {
    return true;
  }
  return (
    !body.querySelector(FORMATTED_SELECTOR) && !FORMATTED_STYLE_REGEX.test(html)
  );
};

const insertSlice = (view: EditorView, slice: Slice) => {
  view.dispatch(
    view.state.tr
      .replaceSelection(slice)
      .scrollIntoView()
      .setMeta('paste', true)
      .setMeta('uiEvent', 'paste'),
  );
};

const tryParse = (parse: () => Slice | null) => {
  try {
    return parse();
  } catch {
    return null; // 해석하지 못하면 기본 붙여넣기에 맡긴다
  }
};

/** 붙여넣은 마크다운을 바로 서식으로 바꾼다. 코드 블록 안에서는 편집기 기본 동작(글자 그대로)을 쓴다 */
export const MarkdownPaste = Extension.create({
  name: 'markdownPaste',
  priority: 1100, // 코드 블록 확장이 VS Code 의 마크다운까지 코드로 바꾸기 전에 처리한다

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('markdownPaste'),
        props: {
          // HTML 없이 글자만 있거나 Shift 를 누르고 붙여넣을 때 불린다.
          // 타입과 달리 null 을 돌려주면 기본 해석을 쓴다
          clipboardTextParser: (text, $context, plain) =>
            tryParse(() =>
              plain
                ? parsePlainText(text, $context)
                : parsePastedMarkdown(text, $context),
            )!,

          handlePaste: (view, event, slice) => {
            const data = event.clipboardData;
            const html = data?.getData('text/html');
            const text = data?.getData('text/plain');
            const { $from } = view.state.selection;
            if (!data || !text || $from.parent.type.spec.code) return false;

            const isVSCode = !!getVSCodeMode(data);
            if (!html && !isVSCode) return false; // clipboardTextParser 가 이미 해석했다

            const hasBlocks =
              slice.content.childCount > 1 ||
              slice.content.firstChild?.type.name !== 'paragraph';
            const isCellText =
              isInTable($from) &&
              (isVSCode || (hasBlocks && !html?.includes('<table')));
            if (!isCellText && !isMarkdownSource(data, html ?? ''))
              return false;

            const parsed = tryParse(() => parsePastedMarkdown(text, $from));
            if (!parsed) return false;
            insertSlice(view, parsed);
            return true;
          },
        },
      }),
    ];
  },
});
