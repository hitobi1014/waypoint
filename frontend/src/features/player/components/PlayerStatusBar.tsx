import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { getExpPercent } from '@/features/player/utils/expPercent.ts';

const BOX = 'w-full shrink-0 lg:w-90';

/** 대시보드 헤더의 레벨 / EXP / 연속 달성 */
export const PlayerStatusBar = () => {
  const { data: stats, isPending } = usePlayerStats();

  if (isPending) return <Skeleton className={`h-23 ${BOX}`} />;

  // 게임화 조회 실패는 대시보드 사용을 막지 않는다: 빈 자리만 남긴다
  if (!stats) {
    return (
      <div
        className={`border-px-line text-muted-foreground border-2 border-dashed px-4 py-3 ${BOX}`}
      >
        레벨 정보를 불러오지 못했습니다
      </div>
    );
  }

  return (
    <section
      aria-label="내 상태"
      className={`bg-card pixel-border flex flex-col gap-2 px-4 py-3 ${BOX}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate">
          <span className="text-primary">LV {stats.level}</span>
          {stats.title && (
            <span className="text-tone-khaki-solid"> {stats.title.name}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <PixelIcon name="zap" className="text-tone-khaki-solid size-4" />
          {stats.currentStreak}일 연속
        </span>
      </div>
      <PixelBar value={getExpPercent(stats)} label="EXP" />
      <div className="text-muted-foreground flex justify-between gap-2">
        <span>
          EXP {stats.expIntoLevel} / {stats.expToNextLevel}
        </span>
        <span>다음 레벨까지 {stats.expToNextLevel - stats.expIntoLevel}</span>
      </div>
    </section>
  );
};
