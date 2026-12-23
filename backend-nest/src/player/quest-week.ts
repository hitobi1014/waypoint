import { toServiceDate } from '../common/constant/time-zones.js';
import { FIXED_QUEST, ROTATION, type Quest } from './quest.js';
import { addDays, dayOfWeek } from './streak-calculator.js';

/** 월요일 00:00 ~ 일요일 24:00 (서울). `start` 는 월요일 `yyyy-MM-dd` */
export interface QuestWeek {
  start: string;
}

/** 순환을 세기 시작하는 월요일 */
const ROTATION_ANCHOR = '2026-01-05';
const DAY_MS = 86_400_000;

/** 날짜가 속한 주 (월요일 시작) */
export function weekOfDate(date: string): QuestWeek {
  return { start: addDays(date, -((dayOfWeek(date) + 6) % 7)) };
}

export const weekOfInstant = (instant: Date): QuestWeek => weekOfDate(toServiceDate(instant));

export const previousWeek = (week: QuestWeek): QuestWeek => ({ start: addDays(week.start, -7) });

/** 일요일 */
export const weekEnd = (week: QuestWeek): string => addDays(week.start, 6);

/** 이 주의 첫 순간 (포함). 서울은 일광절약시간이 없어 고정 오프셋으로 만든다 */
export const weekFrom = (week: QuestWeek): Date => new Date(`${week.start}T00:00:00+09:00`);

/** 다음 주의 첫 순간 (제외) */
const weekUntil = (week: QuestWeek): Date => new Date(`${addDays(week.start, 7)}T00:00:00+09:00`);

export const inWeek = (week: QuestWeek, instant: Date): boolean =>
  instant >= weekFrom(week) && instant < weekUntil(week);

const floorMod = (value: number, divisor: number): number => ((value % divisor) + divisor) % divisor;

/** 고정 1개 + 순환 2개. 날짜로만 정해지므로 저장하지 않는다 */
export function questsOf(week: QuestWeek): Quest[] {
  const weeks = Math.round(
    (Date.parse(`${week.start}T00:00:00Z`) - Date.parse(`${ROTATION_ANCHOR}T00:00:00Z`)) / (7 * DAY_MS),
  );
  return [
    FIXED_QUEST,
    ROTATION[floorMod(2 * weeks, ROTATION.length)],
    ROTATION[floorMod(2 * weeks + 1, ROTATION.length)],
  ];
}
