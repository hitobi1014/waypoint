import { memoizeState, type AssistTarget } from './assistTarget';
import {
  getSourceEdit,
  getSourceLinkEdit,
  getSourceState,
  type TextEdit,
} from './sourceActions';

/** 마크다운 원문 입력란을 서식 버튼에 연결한다 */
export const createSourceTarget = (
  textarea: HTMLTextAreaElement,
): AssistTarget => {
  const getSelection = () => ({
    value: textarea.value,
    start: textarea.selectionStart,
    end: textarea.selectionEnd,
  });

  // value 를 직접 바꾸면 실행 취소가 끊겨서 직접 타이핑한 것처럼 넣는다 (MarkdownSourceInput 참고)
  const apply = (edit: TextEdit | null) => {
    if (!edit) return;
    textarea.focus();
    textarea.setSelectionRange(edit.from, edit.to);
    if (edit.insert) document.execCommand('insertText', false, edit.insert);
    else if (edit.from !== edit.to) document.execCommand('delete');
    textarea.setSelectionRange(edit.start, edit.end);
  };

  return {
    getState: memoizeState(() => getSourceState(getSelection())),
    subscribe: (listener) => {
      document.addEventListener('selectionchange', listener);
      textarea.addEventListener('input', listener);
      return () => {
        document.removeEventListener('selectionchange', listener);
        textarea.removeEventListener('input', listener);
      };
    },
    run: (action) => apply(getSourceEdit(getSelection(), action)),
    setLink: (url) => apply(getSourceLinkEdit(getSelection(), url)),
    removeLink: () => {}, // 원문에서는 링크를 켜진 서식으로 표시하지 않는다
    focus: () => textarea.focus(),
  };
};
