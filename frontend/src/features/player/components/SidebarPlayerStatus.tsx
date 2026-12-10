import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';
import { getExpPercent } from '@/features/player/utils/expPercent.ts';

/** 사이드바 로고 아래의 마스코트, LV, 얇은 EXP 바 */
export const SidebarPlayerStatus = () => {
  const { data: stats } = usePlayerStats();

  // 로딩·실패 때도 같은 높이를 유지해 메뉴가 위아래로 밀리지 않게 한다
  return (
    <div className="border-sidebar-border flex h-20 shrink-0 items-center gap-3 border-b-2 px-4">
      <PlayerMascot state="idle" scale={2} decorative />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span>LV {stats?.level ?? '--'}</span>
        <PixelBar
          value={stats ? getExpPercent(stats) : 0}
          segments={10}
          label="EXP"
          className="h-3"
        />
      </div>
    </div>
  );
};
