import type { ComponentProps, KeyboardEvent } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { getListAction } from './listContinuation';

// 목록 항목에서 Enter 를 누르면 다음 기호를 이어쓰고, 빈 항목이면 목록을 끝낸다
function handleListEnter(e: KeyboardEvent<HTMLTextAreaElement>) {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }
  if (e.nativeEvent.isComposing) return; // 한글 조합을 확정하는 Enter

  const textarea = e.currentTarget;
  const { value, selectionStart, selectionEnd } = textarea;
  if (selectionStart !== selectionEnd) return;

  const action = getListAction(value, selectionStart);
  if (!action) return;
  e.preventDefault();

  // value 를 직접 바꾸면 실행 취소(⌘Z)가 끊긴다. execCommand 는 직접 타이핑한 것처럼
  // 처리되어 취소가 되고, input 이벤트가 발생해 onChange 도 자동으로 불린다
  if (action.type === 'continue') {
    document.execCommand('insertText', false, action.insert);
  } else {
    textarea.setSelectionRange(action.from, action.to);
    document.execCommand('delete');
  }
}

/** 마크다운 원문을 그대로 고치는 입력란 */
export function MarkdownSourceInput(props: ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      {...props}
      onKeyDown={handleListEnter}
      className="font-prose min-h-48"
    />
  );
}
