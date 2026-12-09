import { useSyncExternalStore } from 'react';

// Chrome 이 보내는 설치 이벤트. 표준 타입이 아니라 직접 정의한다
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// 이벤트는 앱이 뜬 직후 한 번만 오고 컴포넌트가 아직 없을 수 있어서, 모듈에 보관한다
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** 앱 시작 시 한 번 호출한다 (main.tsx). 설치 이벤트를 놓치지 않게 일찍 등록한다 */
export const initInstallPrompt = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    // 브라우저 기본 설치 배너를 막고, 우리 버튼에서 직접 연다
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// 이미 설치돼 앱 창(standalone)으로 열린 경우에는 버튼이 필요 없다
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches;

/** 설치 가능할 때만 canInstall 이 true. 설치됐거나 지원하지 않는 브라우저면 false */
export const useInstallPrompt = () => {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => deferredPrompt !== null && !isStandalone(),
  );

  const promptInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    // 한 번 쓴 이벤트는 다시 못 쓴다. 수락하면 appinstalled 가 이어서 온다
    deferredPrompt = null;
    notify();
  };

  return { canInstall, promptInstall };
};
