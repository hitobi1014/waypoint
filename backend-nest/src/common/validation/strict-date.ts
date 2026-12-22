import { z } from 'zod';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `yyyy-MM-dd` 가 실제로 존재하는 날짜인지 (2026-02-30 은 거부) */
export function isValidIsoDate(text: string): boolean {
  const match = DATE_PATTERN.exec(text);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // Date.UTC 는 0~99 년을 1900년대로 해석하므로 setUTCFullYear 로 연도를 그대로 넣는다
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * 날짜는 `yyyy-MM-dd` 문자열만 받는다.
 * "2026-10-22T15:00:00.000Z" 처럼 시각이나 시간대가 붙은 값, 빈 문자열, 숫자는 모두 거부한다.
 * (시간대를 무시하고 앞 날짜만 남기면 한국 시간 10/23 이 10/22 로 저장되기 때문이다.)
 */
export const strictDate = z.string().refine(isValidIsoDate, { message: 'yyyy-MM-dd 형식이어야 합니다' });
