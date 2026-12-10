import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { Quest } from '@/features/quest/types.ts';
import { cn } from '@/lib/utils.ts';

export const QuestItem = ({ quest }: { quest: Quest }) => {
  const { name, rewardExp, progress, completedAt } = quest;

  return (
    <li
      className={cn(
        'bg-px-inset pixel-border flex min-w-0 flex-col gap-2 p-3',
        completedAt && 'pixel-border-mint',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0">{name}</span>
        <span className="text-tone-khaki-solid shrink-0">+{rewardExp} EXP</span>
      </div>
      <div className="mt-auto flex items-center gap-2">
        <PixelBar
          value={(progress.current / progress.target) * 100}
          segments={progress.target}
          label={`${name} 진행률`}
          className="h-3 min-w-0 flex-1"
        />
        {completedAt ? (
          <span className="text-primary flex shrink-0 items-center gap-1">
            <PixelIcon name="check" className="size-4" />
            달성
          </span>
        ) : (
          <span className="text-muted-foreground shrink-0">
            {progress.current}/{progress.target}
          </span>
        )}
      </div>
    </li>
  );
};
