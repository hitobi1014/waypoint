import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * 저장하지 않은 변경이 있으면 화면 이동을 막고(blocker), 새로고침/닫기는 브라우저 경고를 띄운다.
 */
export const useLeaveWarning = (isDirty: boolean) => {
  // 저장 직후의 이동은 막지 않는다. 렌더링 전에 바로 읽혀야 해서 ref 를 쓴다
  const allowedRef = useRef(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !allowedRef.current &&
      isDirty &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!allowedRef.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const allowLeave = useCallback(() => {
    allowedRef.current = true;
  }, []);

  return { blocker, allowLeave };
};
