import { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils.ts';
import { MarkdownView } from './MarkdownView';
import { MarkdownModeToggle, type MarkdownMode } from './MarkdownModeToggle';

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
