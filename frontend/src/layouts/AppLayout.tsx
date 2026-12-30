import { Outlet } from 'react-router-dom';
import { AchievementAnnouncer } from '@/features/achievement/components/AchievementAnnouncer.tsx';
import { QuestAnnouncer } from '@/features/quest/components/QuestAnnouncer.tsx';
import { LevelUpAnnouncer } from '@/features/player/components/LevelUpAnnouncer.tsx';
import { Shortcuts } from '@/features/shortcut/components/Shortcuts.tsx';
import { useCaretAboveKeyboard } from '@/hooks/useCaretAboveKeyboard.ts';
import { MobileTabBar } from '@/layouts/MobileTabBar.tsx';
import Sidebar from '@/layouts/Sidebar.tsx';

export function AppLayout() {
  useCaretAboveKeyboard();

  return (
    <div className="bg-background flex h-dvh flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] md:flex-row">
      {/* 키보드 사용자가 사이드바를 건너뛰고 본문으로 갈 수 있는 링크 (포커스될 때만 보임) */}
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2"
      >
        본문으로 건너뛰기
      </a>
      <Sidebar />
      <main
        id="main-content"
        className="min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        <Outlet />
      </main>
      <MobileTabBar />
      <Shortcuts />
      <LevelUpAnnouncer />
      <AchievementAnnouncer />
      <QuestAnnouncer />
    </div>
  );
}
