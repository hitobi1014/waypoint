import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IconTooltip } from '@/components/pixel/IconTooltip.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button.tsx';
import { TooltipProvider } from '@/components/ui/tooltip.tsx';
import { UserMenu } from '@/features/auth/components/UserMenu.tsx';
import { useNewFeedbackCounts } from '@/features/feedback/api/useFeedback.ts';
import { NewFeedbackCount } from '@/features/feedback/components/NewFeedbackCount.tsx';
import { SidebarPlayerStatus } from '@/features/player/components/SidebarPlayerStatus.tsx';
import { MENU_GROUPS } from '@/layouts/menus.ts';
import { isPathActive } from '@/layouts/navigation.ts';
import { useLayoutUIStore } from '@/layouts/store.ts';
import { cn } from '@/lib/utils.ts';

export default function Sidebar() {
  const location = useLocation();
  const collapsed = useLayoutUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useLayoutUIStore((state) => state.toggleSidebar);
  const { total: newFeedbackCount } = useNewFeedbackCounts();
  const toggleLabel = collapsed ? '사이드 패널 펼치기' : '사이드 패널 접기';
  const isActive = (path: string) => isPathActive(location.pathname, path);

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'bg-sidebar border-sidebar-border hidden shrink-0 flex-col border-r-2 md:flex',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        {/* 로고 영역: 서비스 이름. 마스코트는 아래 상태 줄에 있다 */}
        <div
          className={cn(
            'border-sidebar-border flex h-16 shrink-0 items-center border-b-2',
            collapsed ? 'justify-center' : 'justify-between pr-2 pl-4',
          )}
        >
          <h1
            className={cn(
              'text-sidebar-primary text-base',
              collapsed && 'sr-only',
            )}
          >
            Waypoint
          </h1>
          <IconTooltip
            label={`${toggleLabel} (])`}
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={toggleLabel}
                aria-keyshortcuts="]"
                onClick={toggleSidebar}
              />
            }
          >
            <PixelIcon name={collapsed ? 'panel-open' : 'panel-close'} />
          </IconTooltip>
        </div>

        <SidebarPlayerStatus collapsed={collapsed} />

        {/* RPG 메뉴 목록: 선택된 항목 왼쪽에 깜빡이는 ▶ 커서 */}
        <nav
          aria-label="주 메뉴"
          className={cn('flex flex-col gap-1', collapsed ? 'px-2 py-4' : 'p-4')}
        >
          {MENU_GROUPS.map((group, groupIndex) => (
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
                  <IconTooltip
                    key={item.path}
                    label={item.label}
                    disabled={!collapsed}
                    render={
                      <Link
                        to={item.path}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group/menu relative flex h-10 items-center gap-2 px-2',
                          collapsed && 'justify-center',
                          active
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                        )}
                      />
                    }
                  >
                    {/* 커서 자리는 항상 확보해 글자가 밀리지 않게 한다. hover 때는 멈춘 커서 */}
                    {!collapsed && (
                      <PixelIcon
                        name="play"
                        className={cn(
                          'text-sidebar-primary size-4',
                          active
                            ? 'animate-px-blink'
                            : 'opacity-0 group-hover/menu:opacity-60',
                        )}
                      />
                    )}
                    <PixelIcon
                      name={item.icon}
                      className={active ? 'text-sidebar-primary' : undefined}
                    />
                    <span className={cn(collapsed && 'sr-only')}>
                      {item.label}
                    </span>
                    {item.path === '/projects' && (
                      <NewFeedbackCount
                        count={newFeedbackCount}
                        className={
                          collapsed ? 'absolute -top-1 right-0' : 'ml-auto'
                        }
                      />
                    )}
                  </IconTooltip>
                );
              })}
            </Fragment>
          ))}
        </nav>

        <UserMenu collapsed={collapsed} />
      </aside>
    </TooltipProvider>
  );
}
