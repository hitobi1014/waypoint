import { Outlet } from 'react-router-dom';
import Sidebar from '@/layouts/Sidebar.tsx';

export function AppLayout() {
  return (
    <div className="bg-background flex h-screen">
      {/* 키보드 사용자가 사이드바를 건너뛰고 본문으로 갈 수 있는 링크 (포커스될 때만 보임) */}
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2"
      >
        본문으로 건너뛰기
      </a>
      <Sidebar />
      <main id="main-content" className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
