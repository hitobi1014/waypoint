import type { ActivityDay } from '@/features/player/types.ts';

export interface ActivityCell {
  date: string;
  count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 서버의 날짜 기준(Asia/Seoul)으로 오늘. 'en-CA' 는 yyyy-MM-dd 형식이다 */
export const getSeoulToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(),
  );

/**
 * 잔디 칸을 주(월~일) 단위로 만든다. 서버는 완료가 있는 날만 주므로 빈 날을 채운다.
 * 날짜 계산은 UTC 로만 해서 실행 환경의 시간대에 영향받지 않게 한다.
 * 이번 주의 아직 오지 않은 날은 만들지 않는다.
 */
export const buildActivityWeeks = (
  days: ActivityDay[],
  weeks: number,
  today: string,
): ActivityCell[][] => {
  const counts = new Map(days.map((day) => [day.date, day.count]));
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  // getUTCDay: 일=0 -> 월요일을 0 으로 바꾼다
  const weekday = (new Date(todayMs).getUTCDay() + 6) % 7;
  const start = todayMs - (weekday + (weeks - 1) * 7) * DAY_MS;

  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => start + (w * 7 + d) * DAY_MS)
      .filter((ms) => ms <= todayMs)
      .map((ms) => {
        const date = new Date(ms).toISOString().slice(0, 10);
        return { date, count: counts.get(date) ?? 0 };
      }),
  );
};
