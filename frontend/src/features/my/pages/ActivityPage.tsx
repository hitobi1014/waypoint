import { Link, Navigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { ActivityHeatmap } from '@/features/player/components/ActivityHeatmap.tsx';
import { PlayerStatsPanel } from '@/features/player/components/PlayerStatsPanel.tsx';
import { RecentExpList } from '@/features/player/components/RecentExpList.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

// 모바일 전용. 데스크톱은 /my 에 같은 내용이 있다
const ActivityPage = () => {
  const isMobile = useIsMobile();

  if (!isMobile) return <Navigate to="/my" replace />;

  return (
    <div className="flex flex-col gap-4 p-4">
      <Link
        to="/my"
        className="text-muted-foreground flex min-h-11 items-center gap-2"
      >
        <PixelIcon name="arrow-left" className="size-4" />
        MY
      </Link>
      <h1 className="text-xl">활동 기록</h1>
      <PlayerStatsPanel />
      <ActivityHeatmap />
      <RecentExpList />
    </div>
  );
};

export default ActivityPage;
