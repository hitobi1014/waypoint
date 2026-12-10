import { Navigate } from 'react-router-dom';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { useInstallPrompt } from '@/components/pwa/installPrompt.ts';
import { InstallAppButton } from '@/components/pwa/InstallAppButton.tsx';
import { Button } from '@/components/ui/button';
import { useLogout, useMe } from '@/features/auth/api/useAuth.ts';
import { MyMenuGroup } from '@/features/my/components/MyMenuGroup.tsx';
import { MyMenuLink } from '@/features/my/components/MyMenuLink.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

// 모바일 전용. 데스크톱은 사이드바에 같은 메뉴가 있어서 대시보드로 돌려보낸다
const MyPage = () => {
  const isMobile = useIsMobile();
  const { data: user } = useMe();
  const logout = useLogout();
  const { canInstall } = useInstallPrompt();

  if (!isMobile) return <Navigate to="/" replace />;

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="text-xl">MY</h1>

      <PixelPanel>
        <div className="flex items-center gap-4">
          <PlayerMascot state="idle" scale={3} decorative />
          <div className="min-w-0">
            <p className="truncate">
              {user?.name ?? user?.username ?? '내 계정'}
            </p>
            <p className="text-muted-foreground">GitHub 로그인</p>
          </div>
        </div>
      </PixelPanel>

      <MyMenuGroup title="관리">
        <MyMenuLink to="/labels" icon="tag" label="라벨" />
      </MyMenuGroup>

      <MyMenuGroup title="앱">
        <InstallAppButton className="min-h-14 w-full px-4" />
        {/* 버튼이 안 보이는 이유를 알 수 있게 안내한다 */}
        {!canInstall && (
          <p className="text-muted-foreground px-4 py-3">
            이미 설치했거나, 설치할 수 없는 환경입니다.
          </p>
        )}
      </MyMenuGroup>

      <MyMenuGroup title="계정">
        {logout.isError && (
          <p role="alert" className="text-destructive px-4 py-2">
            로그아웃하지 못했습니다.
          </p>
        )}
        <Button
          variant="ghost"
          className="text-destructive min-h-14 justify-start px-4"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          <PixelIcon name="logout" className="size-6" />
          로그아웃
        </Button>
      </MyMenuGroup>
    </div>
  );
};

export default MyPage;
