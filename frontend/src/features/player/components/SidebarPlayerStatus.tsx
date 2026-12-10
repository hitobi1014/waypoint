import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { getExpPercent } from '@/features/player/utils/expPercent.ts';

/** 사이드바 로고 아래의 LV 와 얇은 EXP 바 */
export const SidebarPlayerStatus = () => {
  const { data: stats } = usePlayerStats();

  // 로딩·실패 때도 같은 높이를 유지해 메뉴가 위아래로 밀리지 않게 한다
  return (
    <div className="border-sidebar-border flex h-16 shrink-0 flex-col justify-center gap-2 border-b-2 px-4">
      <span>LV {stats?.level ?? '--'}</span>
      <PixelBar
        value={stats ? getExpPercent(stats) : 0}
        segments={10}
        label="EXP"
        className="h-3"
      />
    </div>
  );
};
