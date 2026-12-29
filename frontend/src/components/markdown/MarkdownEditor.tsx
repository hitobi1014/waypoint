import { lazy, Suspense, useState } from 'react';
import { cn } from '@/lib/utils.ts';
import { hasFootnote } from './footnotes';
import { MarkdownModeToggle, type MarkdownMode } from './MarkdownModeToggle';
import { MarkdownSourceInput } from './MarkdownSourceInput';

// 편집기 라이브러리가 커서 폼을 열 때만 받는다 (메인 번들에 넣으면 PWA 캐시 한도 2MB 를 넘는다)
const RichMarkdownEditor = lazy(() => import('./rich/RichMarkdownEditor'));

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  /** 주면 글자 수(현재 / 최대)를 보여주고, 넘으면 빨갛게 표시한다 */
  maxLength?: number;
  /** <fieldset disabled> 는 서식 편집기에 적용되지 않아 따로 받는다 */
  disabled?: boolean;
  className?: string;
  /** 서식 편집기는 <label htmlFor> 로 연결되지 않아 이름을 따로 받는다 */
  'aria-label': string;
  'aria-invalid'?: boolean;
}

/**
 * 마크다운 편집기. 서식 편집(입력하는 자리에서 바로 변환)과 마크다운 원문을 토글로 전환한다.
 * 값은 바깥(폼)이 소유하고, 보기 방식만 이 컴포넌트가 가진다.
 */
export function MarkdownEditor({
  value,
  maxLength,
  className,
  ...inputProps
}: MarkdownEditorProps) {
  // 직접 고르기 전에는 내용에 맞춰 정한다. 임시 저장 복원으로 각주가 들어와도 원문 보기로 바뀐다
  const [selectedMode, setSelectedMode] = useState<MarkdownMode | null>(null);
  const mode = selectedMode ?? (hasFootnote(value) ? 'source' : 'rich');

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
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
        <MarkdownModeToggle value={mode} onChange={setSelectedMode} />
      </div>
      {mode === 'rich' ? (
        <Suspense
          fallback={
            <div
              className="bg-px-inset pixel-border pixel-border-strong text-muted-foreground min-h-48 px-3 py-2"
              role="status"
            >
              편집기를 불러오는 중
            </div>
          }
        >
          <RichMarkdownEditor value={value} {...inputProps} />
        </Suspense>
      ) : (
        <MarkdownSourceInput
          {...inputProps}
          value={value}
          onChange={(e) => inputProps.onChange(e.target.value)}
        />
      )}
    </div>
  );
}
