import { format } from 'date-fns';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { Medal } from '@/features/achievement/components/Medal.tsx';
import type { Achievement } from '@/features/achievement/types.ts';
import { getRewardLabel } from '@/features/achievement/utils/rewardLabel.ts';
import { cn } from '@/lib/utils.ts';

export const AchievementCard = ({
  achievement,
}: {
  achievement: Achievement;
}) => {
  const { name, description, earnedAt, progress, reward } = achievement;

  return (
    <li
      className={cn(
        'bg-card pixel-border flex gap-4 p-4',
        earnedAt && 'pixel-border-strong',
      )}
    >
      <Medal earned={!!earnedAt} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className={earnedAt ? undefined : 'text-muted-foreground'}>
          {name}
        </h2>
        <p className="text-muted-foreground">{description}</p>
        {earnedAt ? (
          <p className="text-primary">획득 · {format(earnedAt, 'yyyy.M.d')}</p>
        ) : (
          progress && (
            <div className="flex items-center gap-2">
              <PixelBar
                value={(progress.current / progress.target) * 100}
                segments={10}
                label={`${name} 진행률`}
                className="h-3 min-w-0 flex-1"
              />
              <span className="text-muted-foreground shrink-0">
                {progress.current}/{progress.target}
              </span>
            </div>
          )
        )}
        <p
          className={
            earnedAt ? 'text-tone-khaki-solid' : 'text-muted-foreground'
          }
        >
          {reward ? getRewardLabel(reward) : '???'}
        </p>
      </div>
    </li>
  );
};
