import { type RefObject, useEffect, useRef } from 'react';
import type FullCalendar from '@fullcalendar/react';

/**
 * FullCalendar 는 창 크기가 바뀔 때만 폭을 다시 계산한다.
 * 사이드바를 접고 펼 때처럼 컨테이너 폭만 바뀌는 경우에도 맞춰 준다.
 */
export const useCalendarAutoSize = (
  calendarRef: RefObject<FullCalendar | null>,
) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() =>
      calendarRef.current?.getApi().updateSize(),
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [calendarRef]);

  return containerRef;
};
