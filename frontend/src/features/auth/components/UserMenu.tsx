import { Button } from '@/components/ui/button';
import { IconTooltip } from '@/components/pixel/IconTooltip.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { InstallAppButton } from '@/components/pwa/InstallAppButton.tsx';
import { useLogout, useMe } from '@/features/auth/api/useAuth.ts';
import { cn } from '@/lib/utils.ts';

interface UserMenuProps {
  /** 접힌 사이드바에서는 아이콘만 보인다 */
  collapsed?: boolean;
}

/** 사이드바 아래: 접속한 사용자와 로그아웃 */
export const UserMenu = ({ collapsed = false }: UserMenuProps) => {
  const { data: user } = useMe();
  const logout = useLogout();

  if (!user) return null;

  return (
    <div
      className={cn(
        'border-sidebar-border mt-auto flex flex-col gap-2 border-t-2',
        collapsed ? 'p-2' : 'p-4',
      )}
    >
      {!collapsed && (
        <p className="text-sidebar-foreground truncate px-2">
          {user.name ?? user.username}
        </p>
      )}
      {logout.isError && (
        <p
          role="alert"
          className={cn(
            'text-destructive px-2',
            collapsed && 'flex justify-center',
          )}
        >
          {collapsed && <PixelIcon name="alert" />}
          <span className={cn(collapsed && 'sr-only')}>
            로그아웃하지 못했습니다.
          </span>
        </p>
      )}
      <InstallAppButton iconOnly={collapsed} />
      <IconTooltip
        label="로그아웃"
        disabled={!collapsed}
        render={
          <Button
            variant="ghost"
            className={cn(
              'px-2',
              collapsed ? 'justify-center' : 'justify-start',
            )}
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          />
        }
      >
        <PixelIcon name="logout" className="size-6" />
        <span className={cn(collapsed && 'sr-only')}>로그아웃</span>
      </IconTooltip>
    </div>
  );
};
