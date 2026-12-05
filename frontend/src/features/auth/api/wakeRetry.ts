import { isServerWakingError } from '@/lib/api.ts';

/** 첫 실패부터 이 시간까지 재시도한다 (백엔드 기동 약 3분 + 여유) */
const WAKE_LIMIT_MS = 5 * 60 * 1000;
export const WAKE_RETRY_DELAY_MS = 5000;

/**
 * useQuery 의 retry 에 넣는 함수를 만든다. 서버를 깨우는 중일 때만 재시도한다.
 * 실패 1건에 걸리는 시간이 즉시(502)부터 15초(타임아웃)까지 달라
 * 횟수가 아니라 경과 시간으로 끊는다.
 */
export const createWakeRetry = () => {
  let firstFailedAt = 0;

  return (failureCount: number, error: unknown) => {
    // 새로 시작한 조회의 첫 실패는 failureCount 가 0 이다
    if (failureCount === 0) firstFailedAt = Date.now();

    return (
      isServerWakingError(error) && Date.now() - firstFailedAt < WAKE_LIMIT_MS
    );
  };
};
