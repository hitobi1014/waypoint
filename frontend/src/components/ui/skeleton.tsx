import { cn } from '@/lib/utils';

// 계단식 깜빡임(animate-px-pulse): 움직임 줄이기 설정이면 정적으로 멈춘다
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn('animate-px-pulse bg-muted pixel-border', className)}
      {...props}
    />
  );
}

export { Skeleton };
