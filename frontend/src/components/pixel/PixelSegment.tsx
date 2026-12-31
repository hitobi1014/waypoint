import type { ReactNode } from 'react';
import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils.ts';

export type SegmentTone =
  'neutral' | 'navy' | 'khaki' | 'slate' | 'olive' | 'amber' | 'danger';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  icon: PixelIconName;
  tone: SegmentTone;
}

interface PixelSegmentProps<T extends string> {
  'aria-label': string;
  options: SegmentOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
}

// 선택된 칸: 톤 배경 + 아래쪽 4px 톤 막대.
// (Toggle 기본 스타일의 aria-pressed/hover 배경이 이기지 않도록 같은 변형으로 지정한다)
const SELECTED_CLASS: Record<SegmentTone, string> = {
  neutral:
    'aria-pressed:bg-tone-neutral aria-pressed:hover:bg-tone-neutral aria-pressed:text-tone-neutral-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-neutral-solid)]',
  navy: 'aria-pressed:bg-tone-navy aria-pressed:hover:bg-tone-navy aria-pressed:text-tone-navy-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-navy-solid)]',
  khaki:
    'aria-pressed:bg-tone-khaki aria-pressed:hover:bg-tone-khaki aria-pressed:text-tone-khaki-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-khaki-solid)]',
  slate:
    'aria-pressed:bg-tone-slate aria-pressed:hover:bg-tone-slate aria-pressed:text-tone-slate-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-slate-solid)]',
  olive:
    'aria-pressed:bg-tone-olive aria-pressed:hover:bg-tone-olive aria-pressed:text-tone-olive-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-olive-solid)]',
  amber:
    'aria-pressed:bg-tone-amber aria-pressed:hover:bg-tone-amber aria-pressed:text-tone-amber-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-amber-solid)]',
  danger:
    'aria-pressed:bg-tone-danger aria-pressed:hover:bg-tone-danger aria-pressed:text-tone-danger-ink aria-pressed:shadow-[inset_0_-4px_0_var(--tone-danger-solid)]',
};

/** 여러 값 중 하나를 고르는 한 줄 버튼. 한 테두리 안에 칸을 붙여 좁은 폭에서도 넘치지 않는다 */
export const PixelSegment = <T extends string>({
  options,
  value,
  onValueChange,
  'aria-label': ariaLabel,
}: PixelSegmentProps<T>) => (
  <ToggleGroup
    aria-label={ariaLabel}
    value={value ? [value] : []}
    // 고른 칸을 다시 누르면 빈 배열이 온다. 항상 하나는 고른 상태로 둔다
    onValueChange={([next]) => next && onValueChange(next as T)}
    className="bg-px-inset pixel-border pixel-border-strong w-full items-stretch gap-0 rounded-none"
  >
    {options.map(({ value: optionValue, label, icon, tone }) => (
      <ToggleGroupItem
        key={optionValue}
        value={optionValue}
        className={cn(
          // 폭은 글자 길이에 맞춰 나눈다 (basis auto + 남는 폭을 똑같이)
          'text-muted-foreground h-15 min-w-0 flex-auto flex-col gap-1 bg-transparent px-0 pb-1 leading-5 shadow-none',
          'focus-visible:shadow-[inset_0_0_0_2px_var(--px-mint)]',
          SELECTED_CLASS[tone],
        )}
      >
        <PixelIcon name={icon} className="size-4" />
        <span>{label}</span>
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
