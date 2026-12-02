import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';

interface SubtaskProgressProps {
  total: number;
  done: number;
  className?: string;
}

// 서브태스크 진행률 (예: 2/5). 서브태스크가 없으면 표시하지 않는다.
export const SubtaskProgress = ({
  total,
  done,
  className,
}: SubtaskProgressProps) => {
  if (total === 0) return null;
  return (
    <span
      className={cn(
        'text-muted-foreground inline-flex shrink-0 items-center gap-1',
        className,
      )}
      title={`서브태스크 ${done}/${total} 완료`}
    >
      <PixelIcon name="checkbox-on" className="size-4" />
      {done}/{total}
    </span>
  );
};
