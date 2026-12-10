import { useEffect, useState } from 'react';

/** 값이 delay 동안 바뀌지 않으면 반영한다 (입력마다 요청하지 않게) */
export const useDebouncedValue = <T>(value: T, delay = 250) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
