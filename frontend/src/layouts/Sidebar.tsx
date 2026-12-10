import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';
import { UserMenu } from '@/features/auth/components/UserMenu.tsx';
import { SidebarPlayerStatus } from '@/features/player/components/SidebarPlayerStatus.tsx';
import { isPathActive } from '@/layouts/navigation.ts';
import { cn } from '@/lib/utils.ts';

interface MenuItem {
  path: string;
  icon: PixelIconName;
  label: string;
}

// 그룹 사이에는 점선 구분선이 표시된다
const menuGroups: MenuItem[][] = [
  [
    { path: '/', icon: 'layout', label: '대시보드' },
    { path: '/projects', icon: 'folder', label: '프로젝트' },
    { path: '/tickets', icon: 'list', label: '티켓' },
    { path: '/calendar', icon: 'calendar', label: '캘린더' },
  ],
  [
    { path: '/my', icon: 'home', label: '내 캐릭터' },
    { path: '/quests', icon: 'flag', label: '퀘스트' },
    { path: '/achievements', icon: 'book', label: '도감' },
    { path: '/labels', icon: 'tag', label: '라벨' },
  ],
];

export default function Sidebar() {
  const location = useLocation();
  const isActive = (path: string) => isPathActive(location.pathname, path);

  return (
    <aside className="bg-sidebar border-sidebar-border hidden w-60 shrink-0 flex-col border-r-2 md:flex">
      {/* 로고 영역: 서비스 이름. 마스코트는 아래 상태 줄에 있다 */}
      <div className="border-sidebar-border flex h-16 items-center border-b-2 px-4">
        <h1 className="text-sidebar-primary text-base">Waypoint</h1>
      </div>

      <SidebarPlayerStatus />

      {/* RPG 메뉴 목록: 선택된 항목 왼쪽에 깜빡이는 ▶ 커서 */}
      <nav aria-label="주 메뉴" className="flex flex-col gap-1 p-4">
        {menuGroups.map((group, groupIndex) => (
          <Fragment key={groupIndex}>
            {groupIndex > 0 && (
              <div
                aria-hidden
                className="border-sidebar-border my-2 border-t-2 border-dashed"
              />
            )}
            {group.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group/menu flex h-10 items-center gap-2 px-2',
                    active
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  )}
                >
                  {/* 커서 자리는 항상 확보해 글자가 밀리지 않게 한다. hover 때는 멈춘 커서 */}
                  <PixelIcon
                    name="play"
                    className={cn(
                      'text-sidebar-primary size-4',
                      active
                        ? 'animate-px-blink'
                        : 'opacity-0 group-hover/menu:opacity-60',
                    )}
                  />
                  <PixelIcon
                    name={item.icon}
                    className={active ? 'text-sidebar-primary' : undefined}
                  />
                  {item.label}
                </Link>
              );
            })}
          </Fragment>
        ))}
      </nav>

      <UserMenu />
    </aside>
  );
}
