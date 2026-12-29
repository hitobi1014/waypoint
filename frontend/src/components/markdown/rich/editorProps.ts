import type { EditorOptions } from '@tiptap/react';
import { PROSE_CLASS } from '../proseClass';

interface EditorPropsOptions {
  id?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  disabled: boolean;
}

const isSubmitKey = (event: KeyboardEvent) =>
  event.key === 'Enter' && (event.metaKey || event.ctrlKey);

/** 입력란에 붙일 속성과 키 처리 */
export const createEditorProps = ({
  id,
  ariaLabel,
  ariaInvalid,
  disabled,
}: EditorPropsOptions): EditorOptions['editorProps'] => {
  let isSubmitting = false; // Cmd/Ctrl + Enter 를 누르고 있는 동안

  return {
    attributes: {
      class: PROSE_CLASS,
      role: 'textbox',
      'aria-multiline': 'true',
      ...(id && { id }),
      ...(ariaLabel && { 'aria-label': ariaLabel }),
      ...(ariaInvalid && { 'aria-invalid': 'true' }),
      ...(disabled && { 'aria-disabled': 'true' }),
    },
    handleDOMEvents: {
      // true 를 돌려주면 편집기는 이 키를 처리하지 않는다. 폼의 저장 단축키(useSubmitShortcut)가
      // 받을 수 있게 preventDefault 는 하지 않는다
      keydown: (_view, event) => {
        isSubmitting = isSubmitKey(event);
        return isSubmitting;
      },
      // 저장 단축키가 없는 폼에서는 브라우저가 줄을 바꾸므로 막는다
      beforeinput: (_view, event) => {
        const isLineBreak =
          event.inputType === 'insertParagraph' ||
          event.inputType === 'insertLineBreak';
        if (!isSubmitting || !isLineBreak) return false;
        event.preventDefault();
        return true;
      },
    },
  };
};
