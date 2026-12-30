import { useEffect, useRef, type RefObject } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/toast.tsx';
import {
  applyUpdate,
  takeUpdateResult,
  useAppUpdateStore,
} from '@/features/update/appUpdate.ts';
import { isUserBusy } from '@/features/update/isUserBusy.ts';
import { router } from '@/routes';

const WATCH_INTERVAL_MS = 500;
// 바로 새로고침하면 왜 화면이 바뀌었는지 알 수 없어서, 토스트를 읽을 시간을 준다
const NOTICE_MS = 2000;
const RESULT_TOAST_MS = 8000;

const addResultToast = (result: 'updated' | 'failed') => {
  const isSuccess = result === 'updated';
  const id = toast.add({
    type: isSuccess ? 'success' : 'error',
    title: isSuccess ? '업데이트를 마쳤습니다' : '업데이트하지 못했습니다',
    description: isSuccess
      ? undefined
      : '업데이트 소식에서 다시 시도할 수 있습니다',
    priority: isSuccess ? 'low' : 'high',
    timeout: RESULT_TOAST_MS,
    actionProps: {
      children: isSuccess ? '소식 보기' : '이동',
      onClick: () => {
        toast.close(id);
        void router.navigate('/my/updates');
      },
    },
  });
};

const closeProgress = (toastId: RefObject<string | null>) => {
  if (toastId.current) toast.close(toastId.current);
  toastId.current = null;
};

/** 새 버전을 자동으로 적용하고 진행 상황을 토스트로 알린다. 쓰던 내용이 있으면 마칠 때까지 미룬다 */
export const AppUpdater = () => {
  const phase = useAppUpdateStore((state) => state.phase);
  const queryClient = useQueryClient();

  // 새로고침될 때까지 남겨 두는 스피너 토스트
  const progressToast = useRef<string | null>(null);

  // 결과를 알린다. 가려진 탭이면 사용자가 돌아왔을 때 알린다
  useEffect(() => {
    if (phase === 'failed') closeProgress(progressToast);
    const announce = () => {
      if (document.visibilityState !== 'visible') return;
      const result = takeUpdateResult();
      if (result) addResultToast(result);
    };
    announce();
    document.addEventListener('visibilitychange', announce);
    return () => document.removeEventListener('visibilitychange', announce);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'ready') return;

    let noticedAt = 0;
    let isDelayNoticed = false;

    const watch = () => {
      if (isUserBusy() || queryClient.isMutating() > 0) {
        closeProgress(progressToast);
        if (isDelayNoticed) return;
        isDelayNoticed = true;
        toast.add({
          type: 'info',
          title: '새 버전이 준비됐습니다',
          description: '작성을 마치면 자동으로 업데이트합니다',
          timeout: RESULT_TOAST_MS,
        });
        return;
      }
      if (!progressToast.current) {
        noticedAt = Date.now();
        progressToast.current = toast.add({
          type: 'loading',
          title: '새 버전으로 업데이트하는 중',
          description: '곧 새로고침됩니다',
          timeout: 0,
        });
        return;
      }
      if (Date.now() - noticedAt >= NOTICE_MS) void applyUpdate();
    };

    watch();
    const timer = setInterval(watch, WATCH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [phase, queryClient]);

  return null;
};
