import { cn } from '@/lib/utils.ts';
import { getProgressColor } from '@/features/project/utils/progressUtils.ts';
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from '@/components/ui/progress.tsx';

interface ProjectProgressBarProps {
  progress: number;
  label?: string;
  className?: string;
}
export default function ProjectProgressBar({
  progress,
  className,
  label,
}: ProjectProgressBarProps) {
  return (
    <Progress
      value={progress}
      indicatorClassName={cn(getProgressColor(progress), className)}
    >
      {label && (
        <ProgressLabel className="text-muted-foreground text-sm">
          {label}
        </ProgressLabel>
      )}
      <ProgressValue />
    </Progress>
  );
}
