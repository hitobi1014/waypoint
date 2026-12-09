import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { InstallAppButton } from '@/components/pwa/InstallAppButton.tsx';
import { useLogout, useMe } from '@/features/auth/api/useAuth.ts';

/** 사이드바 아래: 접속한 사용자와 로그아웃 */
export const UserMenu = () => {
  const { data: user } = useMe();
  const logout = useLogout();

  if (!user) return null;

  return (
    <div className="border-sidebar-border mt-auto flex flex-col gap-2 border-t-2 p-4">
      <p className="text-sidebar-foreground truncate px-2">
        {user.name ?? user.username}
      </p>
      {logout.isError && (
        <p role="alert" className="text-destructive px-2">
          로그아웃하지 못했습니다.
        </p>
      )}
      <InstallAppButton />
      <Button
        variant="ghost"
        className="justify-start px-2"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <PixelIcon name="logout" className="size-6" />
        로그아웃
      </Button>
    </div>
  );
};
