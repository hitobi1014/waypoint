import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { getSeoulToday } from '@/features/player/utils/activityGrid.ts';

// parseISO 는 날짜만 있는 문자열을 현지 자정으로 읽는다 (new Date() 는 UTC 로 읽는다)
export const getWeekRange = (weekStart: string, weekEnd: string) =>
  `${format(parseISO(weekStart), 'M/d')} ~ ${format(parseISO(weekEnd), 'M/d')}`;

/** 서울 날짜 기준으로 이번 주에 남은 기간 */
export const getRemainingLabel = (weekEnd: string) => {
  const days = differenceInCalendarDays(
    parseISO(weekEnd),
    parseISO(getSeoulToday()),
  );
  return days <= 0 ? '오늘까지' : `${days}일 남음`;
};
