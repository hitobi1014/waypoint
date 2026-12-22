import type { Clock } from '../clock/clock.js';

/**
 * "오늘", 마감 판단, 완료 날짜, 주 경계의 기준 시간대.
 * 서버 프로세스의 시간대(Cloud Run 은 UTC)와 무관하게 고정한다.
 */
export const SERVICE_ZONE = 'Asia/Seoul';

const serviceDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVICE_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 순간(Date)을 서비스 시간대의 날짜 `yyyy-MM-dd` 로 바꾼다 */
export function toServiceDate(instant: Date): string {
  return serviceDateFormat.format(instant);
}

/** 서비스 시간대 기준의 오늘 날짜 `yyyy-MM-dd` */
export function todayInServiceZone(clock: Clock): string {
  return toServiceDate(clock.now());
}
