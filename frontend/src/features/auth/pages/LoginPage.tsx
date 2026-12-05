import { Navigate, useSearchParams } from 'react-router-dom';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { useMe, useTestLogin } from '@/features/auth/api/useAuth.ts';
import { AuthStatusScreen } from '@/features/auth/components/AuthStatusScreen.tsx';
import { GitHubLoginButton } from '@/features/auth/components/GitHubLoginButton.tsx';
import { TestLoginForm } from '@/features/auth/components/TestLoginForm.tsx';
import { getOAuthErrorMessage } from '@/features/auth/constants/loginError.ts';

export default function LoginPage() {
  const { data: user, isError, failureCount, refetch } = useMe();
  const login = useTestLogin();
  const [searchParams] = useSearchParams();

  // /me 를 먼저 끝내야 XSRF 쿠키가 생긴다
  if (user === undefined) {
    return (
      <AuthStatusScreen
        isError={isError}
        isWaking={failureCount > 0}
        onRetry={() => refetch()}
      />
    );
  }
  if (user) return <Navigate to="/" replace />;

  // 폼을 한 번이라도 제출하면 URL 의 OAuth 에러는 더 보여주지 않는다
  const errorMessage = login.isIdle
    ? getOAuthErrorMessage(searchParams.get('error'))
    : login.error?.message;
  const mascotState = login.isPending
    ? 'working'
    : errorMessage
      ? 'error'
      : 'idle';

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex w-full max-w-96 flex-col gap-6">
        <div className="flex flex-col items-center gap-1">
          <Mascot state={mascotState} scale={6} decorative />
          <h1 className="text-primary text-2xl">Waypoint</h1>
          <p className="text-muted-foreground">나의 퀘스트 로그</p>
        </div>
        <PixelPanel
          title="로그인"
          tone="accent"
          bodyClassName="flex flex-col gap-5 py-6"
        >
          {errorMessage && (
            <div
              role="alert"
              className="bg-tone-danger text-tone-danger-ink pixel-border flex gap-2 p-3 [--pxb-color:var(--tone-danger-solid)]"
            >
              <PixelIcon name="alert" />
              <p>{errorMessage}</p>
            </div>
          )}
          <GitHubLoginButton disabled={login.isPending} />
          {/* 테스트 계정 로그인은 개발 환경에서만 렌더링한다 */}
          {import.meta.env.DEV && (
            <>
              <div className="text-muted-foreground before:border-px-line after:border-px-line flex items-center gap-3 before:flex-1 before:border-t-2 before:border-dashed after:flex-1 after:border-t-2 after:border-dashed">
                또는 테스트 계정
              </div>
              <TestLoginForm login={login} />
            </>
          )}
        </PixelPanel>
      </div>
    </main>
  );
}
