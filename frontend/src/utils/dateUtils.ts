import {
  differenceInCalendarDays,
  format,
  isBefore,
  isValid,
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
export const formatDisplayDateTime = (value: DateInput, fallback?: string) =>
  formatDisplayDate(value, 'yyyy/MM/dd HH:mm', fallback);

/**
 * 시작일/마감일을 기간 문자열로 만든다. 한쪽만 있으면 어떤 날짜인지 단어로 밝힌다.
 * @example
 * formatDateRange('2026-10-01', '2026-10-23') // '2026/10/01 ~ 2026/10/23'
 * formatDateRange(null, '2026-10-23')         // '2026/10/23 마감'
 * formatDateRange('2026-10-01', null)         // '2026/10/01 시작'
 * formatDateRange(null, null)                 // '기간 미정'
 */
export const formatDateRange = (
  startDate: string | null | undefined,
  dueDate: string | null | undefined,
): string => {
  const start = formatDisplayDate(startDate, undefined, '');
  const due = formatDisplayDate(dueDate, undefined, '');
  if (start && due) return `${start} ~ ${due}`;
  if (due) return `${due} 마감`;
  if (start) return `${start} 시작`;
  return '기간 미정';
};

/**
 * Date를 API 전송용 날짜 문자열(yyyy-MM-dd)로 변환한다. 값이 없으면 null.
 */
export const toApiDate = (value: Date | null | undefined): string | null =>
  value ? format(value, 'yyyy-MM-dd') : null;

const TYPED_DATE_PATTERNS = [
  /^(\d{4}|\d{2})(\d{2})(\d{2})$/,
  /^(\d{4}|\d{2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})\.?$/,
  /^(\d{4}|\d{2})년\s*(\d{1,2})월\s*(\d{1,2})일$/,
];

/**
 * 직접 입력한 날짜를 로컬 날짜로 변환한다. 두 자리 연도는 2000년대로 본다.
 * 입력 중이거나 없는 날짜면 undefined.
 * @example
 * parseTypedDate('260130')     // 2026-01-30
 * parseTypedDate('20260130')   // 2026-01-30
 * parseTypedDate('2026.1.30')  // 2026-01-30
 * parseTypedDate('260231')     // undefined
 */
export const parseTypedDate = (text: string): Date | undefined => {
  const trimmed = text.trim();
  for (const pattern of TYPED_DATE_PATTERNS) {
    const match = pattern.exec(trimmed);
    if (!match) continue;
    const [, year, month, day] = match;
    const fullYear = year.length === 2 ? `20${year}` : year;
    if (Number(fullYear) < 1900) return undefined;
    const date = parseISO(
      `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
    );
    return isValid(date) ? date : undefined;
  }
  return undefined;
};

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

/**
 * 남은 일수를 짧은 D-Day 형식으로 포맷팅한다. (formatDDay와 달리 지난 날은 D+N, 당일은 '오늘')
 * @example
 * formatDDayShort(7)    // 'D-7'
 * formatDDayShort(0)    // '오늘'
 * formatDDayShort(-3)   // 'D+3'
 * formatDDayShort(null) // '-'
 */
export const formatDDayShort = (diff: number | null): string => {
  if (diff == null) return '-';
  if (diff === 0) return '오늘';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
};

export const getDaysUntil = (date: string) =>
  differenceInCalendarDays(parseISO(date), new Date());
