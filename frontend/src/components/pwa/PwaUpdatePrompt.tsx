import { useRegisterSW } from 'virtual:pwa-register/react';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button';

// 새 버전을 확인하는 주기. 앱을 오래 켜둬도 새 버전을 알 수 있게 한다
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

// 새 버전이 있을 때만 보이는 안내. 사용자가 [업데이트]를 눌러야 새로고침된다 (입력 중인 내용 보호)
export const PwaUpdatePrompt = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      setInterval(() => {
        void registration.update();
      }, UPDATE_CHECK_INTERVAL_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[1100] max-md:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:inset-x-auto md:right-4 md:w-96"
    >
      <PixelPanel title="새로운 버전이 있습니다">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground">업데이트하면 새로고침돼요.</p>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => setNeedRefresh(false)}>
              나중에
            </Button>
            <Button onClick={() => void updateServiceWorker(true)}>
              업데이트
            </Button>
          </div>
        </div>
      </PixelPanel>
    </div>
  );
};
