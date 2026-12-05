import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useMe } from '@/features/auth/api/useAuth.ts';
import { WakingNotice } from '@/features/auth/components/WakingNotice.tsx';

const GITHUB_LOGIN_URL = '/api/auth/github';

export const GitHubLoginButton = ({ disabled }: { disabled?: boolean }) => {
  const { refetch, failureCount } = useMe();
  const [isChecking, setIsChecking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  // GitHub 에서 뒤로 오면 브라우저가 로딩 상태 그대로 화면을 복원할 수 있다
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsChecking(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const handleClick = async () => {
    setIsChecking(true);
    setHasFailed(false);
    // 페이지를 벗어나면 안내할 수 없으니, 서버가 깨어 있는지 먼저 확인한다
    const { isSuccess, data } = await refetch();

    if (isSuccess && data === null) {
      // OAuth 는 요청이 아니라 페이지 이동이다 (백엔드가 GitHub 로 302)
      // 다음 화면이 뜰 때까지 시간이 걸리므로 로딩 표시는 풀지 않는다
      window.location.assign(GITHUB_LOGIN_URL);
      return;
    }
    // 이미 로그인된 상태(data 있음)면 LoginPage 가 대시보드로 보낸다
    setIsChecking(false);
    setHasFailed(!isSuccess);
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={disabled || isChecking}
        onClick={handleClick}
      >
        <PixelIcon
          name={isChecking ? 'play' : 'github'}
          className={isChecking ? 'animate-px-blink size-6' : 'size-6'}
        />
        {isChecking ? 'GitHub 연결 중...' : 'GitHub로 로그인'}
      </Button>
      {isChecking && failureCount > 0 && <WakingNotice />}
      {hasFailed && (
        <p role="alert" className="text-destructive text-center">
          서버에 접속하지 못했습니다. 잠시 후 다시 시도해주세요.
        </p>
      )}
    </div>
  );
};
