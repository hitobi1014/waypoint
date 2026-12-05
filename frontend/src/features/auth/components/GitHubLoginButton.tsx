import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useMe } from '@/features/auth/api/useAuth.ts';
import { WakingNotice } from '@/features/auth/components/WakingNotice.tsx';

const GITHUB_LOGIN_URL = '/api/auth/github';

export const GitHubLoginButton = ({ disabled }: { disabled?: boolean }) => {
  const { refetch, failureCount } = useMe();
  const [isChecking, setIsChecking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const handleClick = async () => {
    setIsChecking(true);
    setHasFailed(false);
    // 페이지를 벗어나면 안내할 수 없으니, 서버가 깨어 있는지 먼저 확인한다
    const { isSuccess, data } = await refetch();
    // 이동하기 전에 푼다. GitHub 에서 뒤로 오면 화면 상태가 그대로 복원될 수 있다
    setIsChecking(false);

    if (!isSuccess) {
      setHasFailed(true);
      return;
    }
    // 이미 로그인된 상태(data 있음)면 LoginPage 가 대시보드로 보낸다
    // OAuth 는 요청이 아니라 페이지 이동이다 (백엔드가 GitHub 로 302)
    if (data === null) window.location.assign(GITHUB_LOGIN_URL);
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
        {isChecking ? '서버 확인 중...' : 'GitHub로 로그인'}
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
