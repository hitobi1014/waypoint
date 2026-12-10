import {
  getMascotStage,
  getNextStageLevel,
} from '@/components/pixel/mascot/stages.ts';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { MascotNameForm } from '@/features/player/components/MascotNameForm.tsx';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';

/** 큰 마스코트, 진화 단계, 이름 */
export const CharacterPanel = () => {
  const { data: stats, isPending } = usePlayerStats();

  const renderBody = () => {
    if (isPending) return <Skeleton className="h-52" />;
    if (!stats) return <p>캐릭터 정보를 불러오지 못했습니다.</p>;

    const nextLevel = getNextStageLevel(stats.level);

    return (
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="bg-px-inset pixel-border flex shrink-0 flex-col items-center gap-3 px-10 pt-10 pb-4 md:w-72">
          <PlayerMascot state="idle" scale={8} decorative />
          <p className="max-w-full truncate">{stats.mascotName}</p>
          {stats.title && (
            <p className="text-tone-khaki-solid">{stats.title.name}</p>
          )}
          <p className="text-muted-foreground">
            {getMascotStage(stats.level)}단계 ·{' '}
            {nextLevel ? `다음 진화 LV ${nextLevel}` : '마지막 진화'}
          </p>
        </div>
        <div className="min-w-0 flex-1 md:max-w-md">
          <MascotNameForm mascotName={stats.mascotName} />
        </div>
      </div>
    );
  };

  return <PixelPanel title="캐릭터">{renderBody()}</PixelPanel>;
};
