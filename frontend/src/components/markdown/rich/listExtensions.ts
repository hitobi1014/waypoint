import { InputRule } from '@tiptap/react';
import {
  BulletList,
  ListItem,
  OrderedList,
  TaskItem,
  TaskList,
} from '@tiptap/extension-list';
import { TextSelection } from '@tiptap/pm/state';
import { parseList, renderList, renderListItem } from './listMarkdown';

// 항목 사이에 빈 줄이 있는 목록인지. 저장할 때 원문의 간격을 지키려고 기억한다
const looseAttribute = { loose: { default: false, rendered: false } };

export const MarkdownBulletList = BulletList.extend({
  addAttributes: () => looseAttribute,
  parseMarkdown: (token, helpers) =>
    token.ordered ? [] : parseList(token, helpers),
  renderMarkdown: renderList,
});

export const MarkdownOrderedList = OrderedList.extend({
  // 기본 속성의 type(a, i, A...)은 마크다운으로 저장할 수 없어서 숫자만 쓴다
  addAttributes: () => ({
    ...looseAttribute,
    start: {
      default: 1,
      parseHTML: (element: HTMLElement) =>
        Number.parseInt(element.getAttribute('start') ?? '1', 10) || 1,
    },
  }),
  markdownTokenizer: null!, // 기본 목록 해석기를 끈다 (undefined 면 기본값이 살아난다)
  parseMarkdown: (token, helpers) =>
    token.ordered ? parseList(token, helpers) : [],
  renderMarkdown: renderList,
  // 기본 붙여넣기 처리는 번호 목록 안의 서식을 버린다. markdownPaste 가 대신한다
  addProseMirrorPlugins: () => [],
});

export const MarkdownListItem = ListItem.extend({
  renderMarkdown: renderListItem,
});

export const MarkdownTaskList = TaskList.extend({
  addAttributes: () => looseAttribute,
  markdownTokenizer: null!,
  parseMarkdown: null!, // 체크리스트도 글머리 목록과 같은 토큰으로 온다 (parseList)
  renderMarkdown: renderList,
});

/**
 * `- [ ] ` 를 차례로 입력하면 `- ` 에서 이미 글머리 목록이 된다.
 * 기본 규칙은 그 항목 안에 체크리스트를 또 만들어서, 항목 자체를 바꾸는 규칙을 앞에 둔다.
 */
export const MarkdownTaskItem = TaskItem.extend({
  renderMarkdown: renderListItem,

  addInputRules() {
    const { taskList, taskItem } = this.editor.schema.nodes;

    const convertBulletItem = new InputRule({
      find: /^\[([ xX]?)\]\s$/,
      handler: ({ state, range, match }) => {
        const { tr } = state;
        const $start = tr.doc.resolve(range.from);
        if ($start.depth < 3 || $start.index(-1) !== 0) return null;
        if ($start.node(-2).type.name !== 'bulletList') return null;

        tr.delete(range.from, range.to);
        const $from = tr.doc.resolve(range.from);
        const list = $from.node(-2);
        const itemIndex = $from.index(-2);
        const items = [...list.content.content];
        const copyList = (children: typeof items) =>
          children.length ? [list.type.create(list.attrs, children)] : [];

        const before = copyList(items.slice(0, itemIndex));
        const checked = match[1].toLowerCase() === 'x';
        const task = taskList.create(
          list.attrs,
          taskItem.create({ checked }, items[itemIndex].content),
        );
        const listStart = $from.before(-2);
        tr.replaceWith(listStart, $from.after(-2), [
          ...before,
          task,
          ...copyList(items.slice(itemIndex + 1)),
        ]);
        // taskList, taskItem, paragraph 를 차례로 열고 들어간 위치
        const cursor = listStart + (before[0]?.nodeSize ?? 0) + 3;
        tr.setSelection(TextSelection.create(tr.doc, cursor));
      },
    });

    return [convertBulletItem, ...(this.parent?.() ?? [])];
  },
});
