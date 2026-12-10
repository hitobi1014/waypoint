import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { MobileMyView } from '@/features/my/components/MobileMyView.tsx';
import { ActivityHeatmap } from '@/features/player/components/ActivityHeatmap.tsx';
import { CharacterPanel } from '@/features/player/components/CharacterPanel.tsx';
import { EquipmentPanel } from '@/features/player/components/EquipmentPanel.tsx';
import { EffectsToggle } from '@/features/player/components/EffectsToggle.tsx';
import { PlayerStatsPanel } from '@/features/player/components/PlayerStatsPanel.tsx';
import { PlayerStatusBar } from '@/features/player/components/PlayerStatusBar.tsx';
import { RecentExpList } from '@/features/player/components/RecentExpList.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

// 데스크톱은 '내 캐릭터', 모바일은 캐릭터와 메뉴 (구조가 달라 JS 로 나눈다)
const MyPage = () => {
  const isMobile = useIsMobile();

  if (isMobile) return <MobileMyView />;

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl">내 캐릭터</h1>
          <p className="text-muted-foreground">외형과 기록</p>
        </div>
        <PlayerStatusBar />
      </header>
      <CharacterPanel />
      <EquipmentPanel />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <ActivityHeatmap />
          <RecentExpList />
        </div>
        <div className="flex flex-col gap-6">
          <PlayerStatsPanel />
          <PixelPanel title="설정">
            <EffectsToggle />
          </PixelPanel>
        </div>
      </div>
    </div>
  );
};

export default MyPage;
