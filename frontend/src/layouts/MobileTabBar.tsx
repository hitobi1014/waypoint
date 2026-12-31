import { Link, useLocation } from 'react-router-dom';
import { useNewFeedbackCounts } from '@/features/feedback/api/useFeedback.ts';
import { NewFeedbackCount } from '@/features/feedback/components/NewFeedbackCount.tsx';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';
import { isFormPath, isPathActive } from '@/layouts/navigation.ts';
import { cn } from '@/lib/utils.ts';

interface TabItem {
  path: string;
  label: string;
  // 아이콘 이름 또는 마스코트 (MY 탭)
  icon: PixelIconName | 'mascot';
}

const TABS: TabItem[] = [
  { path: '/', label: '대시보드', icon: 'layout' },
  { path: '/projects', label: '프로젝트', icon: 'folder' },
  { path: '/tickets', label: '티켓', icon: 'list' },
  { path: '/calendar', label: '캘린더', icon: 'calendar' },
  { path: '/my', label: 'MY', icon: 'mascot' },
];

// 모바일(md 미만) 하단 내비게이션. 데스크톱은 Sidebar 를 쓴다
export const MobileTabBar = () => {
  const { pathname } = useLocation();
  const { total: newFeedbackCount } = useNewFeedbackCounts();

  // 생성/수정 화면은 하단 버튼이 이미 있어서 탭바를 숨긴다
  if (isFormPath(pathname)) return null;

  return (
    <nav
      aria-label="주 메뉴"
      className="bg-sidebar border-sidebar-border flex shrink-0 border-t-2 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {TABS.map((tab) => {
        const active = isPathActive(pathname, tab.path);
        return (
          <Link
            key={tab.path}
            to={tab.path}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5',
              active
                ? 'bg-sidebar-accent text-sidebar-primary'
                : 'text-sidebar-foreground',
            )}
          >
            {tab.icon === 'mascot' ? (
              <PlayerMascot
                state="idle"
                scale={2}
                decorative
                className="size-6"
              />
            ) : (
              <PixelIcon name={tab.icon} />
            )}
            <span className="truncate">{tab.label}</span>
            {tab.path === '/projects' && (
              <NewFeedbackCount
                count={newFeedbackCount}
                className="absolute top-1 left-1/2 ml-2"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
};
