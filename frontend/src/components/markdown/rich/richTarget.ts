import type { Editor } from '@tiptap/react';
import {
  memoizeState,
  type AssistAction,
  type AssistTarget,
} from '../assist/assistTarget';

const HEADING_LEVELS = [1, 2, 3] as const;

/** 커서를 감싼 목록 항목들의 종류. 가장 가까운 항목이 맨 앞이다 */
const getItemTypes = (editor: Editor) => {
  const { $from } = editor.state.selection;
  const types: string[] = [];
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const { name } = $from.node(depth).type;
    if (name === 'listItem' || name === 'taskItem') types.push(name);
  }
  return types;
};

/** 제목 없음 → 1 → 2 → 3 → 제목 없음 */
const getNextHeading = (editor: Editor) => {
  const current = HEADING_LEVELS.find((level) =>
    editor.isActive('heading', { level }),
  );
  if (!current) return HEADING_LEVELS[0];
  return HEADING_LEVELS[HEADING_LEVELS.indexOf(current) + 1] ?? null;
};

type RunAction = Exclude<AssistAction, 'link'>;

/** 서식 편집기를 서식 버튼에 연결한다 */
export const createRichTarget = (editor: Editor): AssistTarget => {
  // 실행과 "할 수 있는지" 확인이 같은 명령을 쓰게 한다
  const command = (action: RunAction, canOnly: boolean): boolean => {
    const chain = canOnly
      ? editor.can().chain()
      : editor.chain().focus(undefined, { scrollIntoView: false });
    const [itemType, parentType] = getItemTypes(editor);
    switch (action) {
      case 'indent':
        return !!itemType && chain.sinkListItem(itemType).run();
      case 'outdent':
        // 맨 바깥 항목을 내어쓰면 목록이 풀리므로 하위 항목에서만 한다
        return !!parentType && chain.liftListItem(itemType).run();
      case 'bullet':
        return chain.toggleBulletList().run();
      case 'ordered':
        return chain.toggleOrderedList().run();
      case 'task':
        return chain.toggleTaskList().run();
      case 'heading': {
        const level = getNextHeading(editor);
        return level
          ? chain.setHeading({ level }).run()
          : chain.setParagraph().run();
      }
      case 'bold':
        return chain.toggleBold().run();
      case 'code':
        return chain.toggleCode().run();
    }
  };

  const ACTIONS: RunAction[] = [
    'outdent',
    'indent',
    'bullet',
    'ordered',
    'task',
    'heading',
    'bold',
    'code',
  ];
  const ACTIVE_NAMES: [AssistAction, string][] = [
    ['heading', 'heading'],
    ['bold', 'bold'],
    ['code', 'code'],
    ['link', 'link'],
  ];
  const LIST_ACTIONS: Record<string, AssistAction> = {
    bulletList: 'bullet',
    orderedList: 'ordered',
    taskList: 'task',
  };

  const getActiveList = (): AssistAction[] => {
    const { $from } = editor.state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const action = LIST_ACTIONS[$from.node(depth).type.name];
      if (action) return [action];
    }
    return [];
  };

  return {
    getState: memoizeState(() => ({
      active: [
        ...getActiveList(),
        ...ACTIVE_NAMES.filter(([, name]) => editor.isActive(name)).map(
          ([action]) => action,
        ),
      ],
      disabled: ACTIONS.filter((action) => !command(action, true)),
    })),
    subscribe: (listener) => {
      editor.on('transaction', listener);
      return () => editor.off('transaction', listener);
    },
    run: (action) => command(action, false),
    setLink: (url) => {
      const chain = editor.chain().focus();
      if (editor.state.selection.empty && !editor.isActive('link')) {
        chain
          .insertContent({
            type: 'text',
            text: url,
            marks: [{ type: 'link', attrs: { href: url } }],
          })
          .unsetMark('link')
          .run();
        return;
      }
      chain.extendMarkRange('link').setLink({ href: url }).run();
    },
    removeLink: () =>
      editor.chain().focus().extendMarkRange('link').unsetLink().run(),
    focus: () => editor.commands.focus(),
  };
};
