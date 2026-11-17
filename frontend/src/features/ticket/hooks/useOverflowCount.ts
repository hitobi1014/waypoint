import { useLayoutEffect, useRef, useState } from 'react';

// flex-wrap + 한 줄 높이 고정(overflow-hidden) 컨테이너에서
// 둘째 줄 이후로 밀려나 가려진 자식 개수를 반환한다.
// deps: 자식 목록이 바뀔 때 다시 측정하기 위한 값 (예: 라벨 배열)
export const useOverflowCount = <T extends HTMLElement>(deps: unknown) => {
  const ref = useRef<T>(null);
  const [hiddenCount, setHiddenCount] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const children = Array.from(el.children) as HTMLElement[];
      if (children.length === 0) {
        setHiddenCount(0);
        return;
      }
      // 첫 줄 요소들은 offsetTop이 같고, 줄바꿈된 요소는 더 크다
      const firstRowTop = children[0].offsetTop;
      setHiddenCount(children.filter((c) => c.offsetTop > firstRowTop).length);
    };

    measure(); // 첫 페인트 전에 한 번 측정
    const observer = new ResizeObserver(measure); // 컨테이너 폭이 바뀔 때마다 재측정
    observer.observe(el);

    return () => observer.disconnect();
  }, [deps]);

  return { ref, hiddenCount };
};
