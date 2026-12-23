export interface Streak {
  current: number;
  longest: number;
}

const DAY_MS = 86_400_000;

/** `yyyy-MM-dd` 에 일수를 더한다 (날짜 계산만 하므로 UTC 로 다뤄도 시간대 영향이 없다) */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = 일요일 ... 6 = 토요일 */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

const isWeekend = (date: string): boolean => dayOfWeek(date) === 0 || dayOfWeek(date) === 6;

/**
 * 연속 달성 일수 계산.
 * - 완료한 날은 주말이든 평일이든 1일을 더한다
 * - 완료가 없는 날은 지난 평일일 때만 끊는다 (주말과 아직 끝나지 않은 오늘은 건너뛴다)
 */
export function calculateStreak(completedDates: ReadonlySet<string>, today: string): Streak {
  if (completedDates.size === 0) return { current: 0, longest: 0 };

  let date = [...completedDates].sort()[0];
  let current = 0;
  let longest = 0;
  while (date <= today) {
    if (completedDates.has(date)) {
      current++;
      longest = Math.max(longest, current);
    } else if (date !== today && !isWeekend(date)) {
      current = 0;
    }
    date = addDays(date, 1);
  }
  return { current, longest };
}
