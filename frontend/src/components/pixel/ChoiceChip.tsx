import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils.ts';

/** 여러 선택지 중 하나를 고르는 버튼. 선택 여부는 aria-pressed 로 알린다 */
export const ChoiceChip = ({
  selected,
  className,
  ...props
}: ComponentProps<'button'> & { selected: boolean }) => (
  <button
    type="button"
    aria-pressed={selected}
    className={cn(
      'pixel-border focus-visible:outline-ring min-h-11 px-3 focus-visible:outline-2 focus-visible:outline-offset-2',
      selected ? 'bg-sidebar-accent text-primary' : 'bg-px-inset',
      'disabled:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
);
