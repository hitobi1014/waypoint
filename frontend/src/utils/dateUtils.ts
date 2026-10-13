import {
  format,
  isBefore,
  isValid,
  parse,
  parseISO,
  startOfDay,
} from 'date-fns';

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
export const formatDisplayDateTime = (value: DateInput, fallback: '-') =>
  formatDisplayDate(value, 'yyyy/MM/dd HH:mm', fallback);

/**
 * yyyy/MM/dd 형식의 날짜가 오늘보다 이전인지 판별한다.
 * - 어제 이전 → true (지남)
 * - 오늘 → false (안 지남)
 * - 미래 / 값 없음 / 잘못된 형식 → false
 */
export const isBeforeToday = (
  value: string | null | undefined,
  pattern = 'yyyy/MM/dd',
): boolean => {
  if (!value) return false;

  const date = parse(value, pattern, new Date()); // 해당 날짜의 00:00 (로컬)
  if (!isValid(date)) return false;

  return isBefore(date, startOfDay(new Date()));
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
