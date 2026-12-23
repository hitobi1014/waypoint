import { describe, expect, it } from 'vitest';
import { addDays, calculateStreak, dayOfWeek } from './streak-calculator.js';

/** 2026-12-07 은 월요일, 12-12/13 은 주말이다 */
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const streak = (today: number, ...completed: number[]) => calculateStreak(new Set(completed.map(day)), day(today));

describe('연속 달성 계산', () => {
  it('완료가 없으면 0', () => {
    expect(streak(10)).toEqual({ current: 0, longest: 0 });
  });

  it('주말에 완료가 없어도 이어진다', () => {
    expect(streak(14, 10, 11, 14)).toEqual({ current: 3, longest: 3 });
  });

  it('주말에 완료하면 일수가 올라간다', () => {
    expect(streak(14, 11, 12, 14)).toEqual({ current: 3, longest: 3 });
  });

  it('평일 하루가 비면 끊기고, 최장 기록은 남는다', () => {
    expect(streak(10, 7, 8, 10)).toEqual({ current: 1, longest: 2 });
  });

  it('오늘 아직 완료가 없어도 어제까지의 기록이 유지된다', () => {
    expect(streak(10, 8, 9)).toEqual({ current: 2, longest: 2 });
  });

  it('어제(평일)가 비었으면 현재 기록은 0', () => {
    expect(streak(10, 7, 8)).toEqual({ current: 0, longest: 2 });
  });
});

describe('날짜 도우미', () => {
  it('월, 연 경계를 넘어 일수를 더한다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-10', -7)).toBe('2026-12-03');
  });

  it('요일은 일요일이 0이다', () => {
    expect(dayOfWeek('2026-12-07')).toBe(1);
    expect(dayOfWeek('2026-12-13')).toBe(0);
  });
});
