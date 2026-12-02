import type { ReactNode } from 'react';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import { cn } from '@/lib/utils.ts';

interface PixelStateProps {
  /** empty: 데이터 없음 / error: 불러오기 실패 */
  state: 'empty' | 'error';
  title: string;
  description?: string;
  /** 버튼 등 (예: 다시 시도) */
  action?: ReactNode;
  className?: string;
}

/** 빈 화면, 에러 화면 공통 틀: 마스코트 + 메시지 + 액션 */
export function PixelState({
  state,
  title,
  description,
  action,
  className,
}: PixelStateProps) {
  return (
    <div
      role={state === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex min-h-56 flex-col items-center justify-center gap-3 text-center',
        className,
      )}
    >
      <Mascot state={state} scale={4} decorative />
      <p className={state === 'error' ? 'text-destructive' : undefined}>
        {title}
      </p>
      {description && <p className="text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
