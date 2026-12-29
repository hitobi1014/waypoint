import { Table, TableCell, TableHeader } from '@tiptap/extension-table';

/** 표: 있는 셀의 내용만 고친다. 행과 열은 원문 보기에서 바꾼다 */
export const MarkdownTable = Table.extend({
  addKeyboardShortcuts() {
    const moveTo = (direction: 'next' | 'previous') => () => {
      if (!this.editor.isActive('table')) return false;
      if (direction === 'next') this.editor.commands.goToNextCell();
      else this.editor.commands.goToPreviousCell();
      return true; // 마지막 셀에서도 행을 추가하거나 포커스를 옮기지 않는다
    };

    return {
      ...this.parent?.(),
      Tab: moveTo('next'),
      'Shift-Tab': moveTo('previous'),
      // 마크다운 표의 셀은 한 줄이라 줄을 나눌 수 없다
      Enter: moveTo('next'),
      'Shift-Enter': moveTo('next'),
    };
  },

  // 기본 구현은 표 앞뒤에 줄바꿈을 붙여, 저장할 때마다 빈 줄이 늘어난다
  renderMarkdown(node, helpers, context) {
    const table: string = this.parent?.(node, helpers, context) ?? '';
    return table.replace(/^\n+|\n+$/g, '');
  },
});

// 셀 안에는 목록 같은 블록을 넣을 수 없다
export const MarkdownTableCell = TableCell.extend({ content: 'paragraph' });
export const MarkdownTableHeader = TableHeader.extend({ content: 'paragraph' });
