import { cn } from '@/lib/utils.ts';

interface PixelBarProps {
  /** 0~100 */
  value: number;
  /** 칸 수 (기본 20) */
  segments?: number;
  /** 채워진 칸 색 (예: getProgressColor(value)) */
  fillClassName?: string;
  /** 접근성용 이름 */
  label: string;
  className?: string;
}

/** HP바 같은 칸 단위 진행률 바. 값은 기존 데이터(완료/전체 비율)만 받는다. */
export function PixelBar({
  value,
  segments = 20,
  fillClassName = 'bg-primary',
  label,
  className,
}: PixelBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const filled = Math.round((clamped / 100) * segments);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        'bg-px-inset pixel-border pixel-border-strong flex h-4 w-full gap-0.5 p-0.5',
        className,
      )}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            'h-full flex-1',
            i < filled ? fillClassName : 'bg-px-line',
          )}
        />
      ))}
    </div>
  );
}
