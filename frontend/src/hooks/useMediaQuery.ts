import { useSyncExternalStore } from 'react';

/** CSS 만으로 안 되는 구조 분기에만 쓴다. 평소 반응형은 Tailwind 브레이크포인트로 처리한다 */
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );

// 모바일 기준은 Tailwind md(768px) 미만
export const useIsMobile = () => !useMediaQuery('(min-width: 768px)');
