import { cn } from '@/lib/utils.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';

interface ProjectProgressBarProps {
  progress: number;
  label?: string;
  className?: string;
}

// 프로젝트 진행률: 라벨 + 퍼센트 + HP바(PixelBar). 색은 getProgressColor 구간(30/70%)
export default function ProjectProgressBar({
  progress,
  className,
  label,
}: ProjectProgressBarProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between">
        {label && <span className="text-muted-foreground">{label}</span>}
        <span className="ml-auto tabular-nums">{progress}%</span>
      </div>
      <PixelBar
        value={progress}
        label={label ?? '진행률'}
        fillClassName={getProgressColor(progress)}
      />
    </div>
  );
}
