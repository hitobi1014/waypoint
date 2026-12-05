import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { WakingNotice } from '@/features/auth/components/WakingNotice.tsx';

interface AuthStatusScreenProps {
  isError: boolean;
  /** 서버를 깨우느라 재시도하는 중 */
  isWaking: boolean;
  onRetry: () => void;
}

/** 로그인 여부를 확인하는 동안, 또는 확인에 실패했을 때의 전체 화면 */
export const AuthStatusScreen = ({
  isError,
  isWaking,
  onRetry,
}: AuthStatusScreenProps) => (
  <main className="flex min-h-screen items-center justify-center p-4">
    {isError ? (
      <PixelState
        state="error"
        title="서버에 접속하지 못했습니다."
        action={
          <Button variant="outline" onClick={onRetry}>
            다시 시도
          </Button>
        }
      />
    ) : (
      <div className="flex flex-col items-center gap-3">
        <Mascot state="working" scale={4} decorative />
        {isWaking ? (
          <WakingNotice />
        ) : (
          <p role="status" className="text-muted-foreground">
            접속 확인 중...
          </p>
        )}
      </div>
    )}
  </main>
);
