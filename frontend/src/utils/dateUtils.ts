import { format, isBefore, isValid, parseISO, startOfDay } from 'date-fns';

type DateInput = string | Date | null | undefined;

export const formatDisplayDate = (
  value: DateInput,
  pattern = 'yyyy/MM/dd',
  fallback = '-',
): string => {
  if (!value) return fallback;
  const date = typeof value === 'string' ? parseISO(value) : value;
  return isValid(date) ? format(date, pattern) : fallback;
};

// 시간 필요시
export const formatDisplayDateTime = (value: DateInput, fallback?: string) =>
  formatDisplayDate(value, 'yyyy/MM/dd HH:mm', fallback);

/**
 * Date를 API 전송용 날짜 문자열(yyyy-MM-dd)로 변환한다. 값이 없으면 null.
 */
export const toApiDate = (value: Date | null | undefined): string | null =>
  value ? format(value, 'yyyy-MM-dd') : null;

/**
 * ISO 날짜(yyyy-MM-dd)가 오늘보다 이전인지 판별한다. (오늘 / 미래 / 값 없음 → false)
 */
export const isPastDate = (value: string | null | undefined): boolean => {
  if (!value) return false;
  const date = parseISO(value);
  return isValid(date) && isBefore(date, startOfDay(new Date()));
};

/**
 * 남은 일수를 D-Day 형식의 문자열로 포맷팅한다.
 * @param diff - 남은 일수 (양수: 남은 일수, 음수: 지난 일수, 0: 당일, null: 정보 없음)
 * @returns D-Day 형식 문자열
 * @example
 * formatDDay(7)    // 'D-7'
 * formatDDay(0)    // 'D-Day'
 * formatDDay(-3)   // '3일 지남'
 * formatDDay(null) // '-'
 */
export const formatDDay = (diff: number | null): string => {
  if (diff === null || diff === undefined) return '-';
  if (diff === 0) return 'D-Day';
  return diff > 0 ? `D-${diff}` : `${Math.abs(diff)}일 지남`;
};
