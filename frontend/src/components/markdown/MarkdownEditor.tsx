import { useState, type KeyboardEvent } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils.ts';
import { MarkdownView } from './MarkdownView';
import { MarkdownModeToggle, type MarkdownMode } from './MarkdownModeToggle';
import { getListAction } from './listContinuation';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  /** 처음 보여줄 보기 방식 (기본: 편집) */
  defaultMode?: MarkdownMode;
  /** 주면 글자 수(현재 / 최대)를 보여주고, 넘으면 빨갛게 표시한다 */
  maxLength?: number;
  className?: string;
  'aria-invalid'?: boolean;
}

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

/**
 * 마크다운 편집기. 편집 / 분할 / 미리보기를 토글로 전환한다.
 * 값은 바깥(폼)이 소유하고, 보기 방식만 이 컴포넌트가 가진다.
 */
export function MarkdownEditor({
  value,
  onChange,
  id,
  placeholder,
  defaultMode = 'edit',
  maxLength,
  className,
  'aria-invalid': ariaInvalid,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<MarkdownMode>(defaultMode);
  const showEditor = mode !== 'preview';
  const showPreview = mode !== 'edit';

  return (
    // @container: 아래 @2xl 은 화면이 아니라 이 편집기의 폭을 기준으로 한다
    <div className={cn('@container flex flex-col gap-2', className)}>
      <div className="flex items-center justify-end gap-3">
        {maxLength !== undefined && (
          <span
            className={cn(
              'text-muted-foreground',
              value.length > maxLength && 'text-destructive',
            )}
          >
            {value.length} / {maxLength}
          </span>
        )}
        <MarkdownModeToggle value={mode} onChange={setMode} />
      </div>
      <div
        className={cn(
          'grid gap-3',
          mode === 'split' && 'grid-cols-1 @2xl:grid-cols-2',
        )}
      >
        {showEditor && (
          <Textarea
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleListEnter}
            placeholder={placeholder}
            aria-invalid={ariaInvalid}
            className="font-prose min-h-48"
          />
        )}
        {showPreview && (
          <div
            className="bg-px-inset pixel-border pixel-border-strong min-h-48 min-w-0 px-3 py-2"
            aria-label="미리보기"
          >
            {value.trim() ? (
              <MarkdownView>{value}</MarkdownView>
            ) : (
              <p className="text-muted-foreground">미리볼 내용이 없습니다</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
