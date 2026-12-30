import { registerSW } from 'virtual:pwa-register';
import { create } from 'zustand';
import { BUILD_ID } from '@/features/update/buildId.ts';

/**
 * - ready: 새 버전을 받아 두었고, 새로고침만 하면 된다
 * - applying: 새로고침을 기다리는 중
 * - failed: 업데이트하지 못했다. 자동으로는 다시 시도하지 않는다 (새로고침 반복 방지)
 */
type UpdatePhase = 'idle' | 'ready' | 'applying' | 'failed';

// 앱을 오래 켜둬도 새 버전을 알 수 있게 한다
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
// 앱으로 돌아올 때마다 확인하되 너무 잦지 않게 한다
const RETURN_CHECK_GAP_MS = 5 * 60 * 1000;
const APPLY_TIMEOUT_MS = 10 * 1000;
// 새로고침 전의 빌드. 새로고침 뒤에 실제로 바뀌었는지 비교한다
const PREVIOUS_BUILD_KEY = 'app-update-previous-build';

export const useAppUpdateStore = create<{ phase: UpdatePhase }>()(() => ({
  phase: 'idle',
}));

const getPhase = () => useAppUpdateStore.getState().phase;
const setPhase = (phase: UpdatePhase) => useAppUpdateStore.setState({ phase });

let activateNewVersion: () => Promise<void> = async () => {};
// 다른 탭이 먼저 업데이트해서, 이 탭은 새로고침만 남은 상태
let isActivated = false;
let updateResult: 'updated' | 'failed' | null = null;

const markReady = () => {
  if (getPhase() === 'idle') setPhase('ready');
};

const watchNewVersion = (registration: ServiceWorkerRegistration) => {
  let checkedAt = Date.now();
  const check = () => {
    checkedAt = Date.now();
    // 오프라인이면 실패한다. 다음 확인 때 다시 시도한다
    registration.update().catch(() => {});
  };

  setInterval(check, CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - checkedAt >= RETURN_CHECK_GAP_MS) check();
  });
};

/** 앱 시작 시 한 번 호출한다 (main.tsx) */
export const initAppUpdate = () => {
  const previousBuild = sessionStorage.getItem(PREVIOUS_BUILD_KEY);
  sessionStorage.removeItem(PREVIOUS_BUILD_KEY);
  if (previousBuild) {
    updateResult = previousBuild === BUILD_ID ? 'failed' : 'updated';
    if (updateResult === 'failed') setPhase('failed');
  }

  activateNewVersion = registerSW({
    immediate: true,
    onNeedRefresh: markReady,
    onNeedReload() {
      isActivated = true;
      // 다른 탭이 업데이트한 것이면, 이 탭에서 쓰던 내용이 있을 수 있어 바로 새로고침하지 않는다
      if (getPhase() === 'applying') window.location.reload();
      else markReady();
    },
    onRegisteredSW(_url, registration) {
      if (registration) watchNewVersion(registration);
    },
  });
};

/** 업데이트가 끝났거나 실패했으면 그 결과를 한 번만 돌려준다 */
export const takeUpdateResult = () => {
  const result = updateResult;
  updateResult = null;
  return result;
};

/** 받아 둔 새 버전으로 바꾸고 새로고침한다 */
export const applyUpdate = async () => {
  setPhase('applying');
  sessionStorage.setItem(PREVIOUS_BUILD_KEY, BUILD_ID);

  if (isActivated) {
    window.location.reload();
    return;
  }
  // 새 버전이 켜지면 onNeedReload 가 새로고침한다
  setTimeout(() => {
    sessionStorage.removeItem(PREVIOUS_BUILD_KEY);
    updateResult = 'failed';
    setPhase('failed');
  }, APPLY_TIMEOUT_MS);
  await activateNewVersion();
};

/**
 * 저장된 앱 파일을 모두 비우고 서버에서 새로 받는다. 자동 업데이트가 안 될 때 쓴다.
 * 서버에 연결되는지 확인한 뒤에 불러야 한다 (오프라인이면 앱이 열리지 않는다)
 */
export const reinstallApp = async () => {
  const phaseBefore = getPhase();
  setPhase('applying');
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations();
    await Promise.all((registrations ?? []).map((item) => item.unregister()));
    const cacheNames = await window.caches?.keys();
    await Promise.all(
      (cacheNames ?? []).map((name) => window.caches.delete(name)),
    );
  } catch (error: unknown) {
    setPhase(phaseBefore);
    throw error;
  }
  sessionStorage.setItem(PREVIOUS_BUILD_KEY, BUILD_ID);
  window.location.reload();
};
