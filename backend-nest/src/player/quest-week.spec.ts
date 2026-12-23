import { describe, expect, it } from 'vitest';
import { ACTIVE_3_DAYS, DOCUMENT_1, HIGH_2, ON_TIME_3, ROTATION, SUBTASK_5, TICKET_5 } from './quest.js';
import { addDays } from './streak-calculator.js';
import { inWeek, previousWeek, questsOf, weekEnd, weekOfDate, weekOfInstant } from './quest-week.js';

const codes = (date: string) => questsOf(weekOfDate(date)).map((quest) => quest.code);

describe('퀘스트 주 계산과 순환', () => {
  it('주는 서울 월요일 00:00부터 일요일 24:00까지다', () => {
    const week = weekOfDate('2026-12-10');
    const mondayFirst = new Date('2026-12-13T15:00:00Z'); // 서울 12/14(월) 00:00

    expect(week.start).toBe('2026-12-07');
    expect(weekEnd(week)).toBe('2026-12-13');
    expect(inWeek(week, new Date('2026-12-06T15:00:00Z'))).toBe(true);
    expect(inWeek(week, new Date('2026-12-06T14:59:59Z'))).toBe(false);
    expect(inWeek(week, new Date('2026-12-13T14:59:59Z'))).toBe(true); // 서울 12/13(일) 23:59:59
    expect(inWeek(week, mondayFirst)).toBe(false);
    expect(weekOfInstant(mondayFirst).start).toBe('2026-12-14');
  });

  it('일요일은 그 주의 끝이고 월요일은 새 주의 시작이다', () => {
    expect(weekOfDate('2026-12-13').start).toBe('2026-12-07');
    expect(weekOfDate('2026-12-14').start).toBe('2026-12-14');
    expect(previousWeek(weekOfDate('2026-12-14')).start).toBe('2026-12-07');
  });

  it('연말을 넘는 주도 한 주다', () => {
    const week = weekOfDate('2027-01-01');

    expect(week.start).toBe('2026-12-28');
    expect(weekEnd(week)).toBe('2027-01-03');
    expect(week).toEqual(weekOfDate('2026-12-28'));
    expect(codes('2027-01-01')).toEqual(codes('2027-01-03'));
  });

  it('고정 1개와 순환 2개이고, 5주 동안 순환 풀의 각 항목이 두 번씩 나온다', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 5; i++) {
      const week = { start: addDays('2026-12-07', i * 7) };
      const quests = questsOf(week);
      expect(quests[0]).toBe(TICKET_5);
      expect(new Set(quests).size).toBe(3);
      for (const quest of quests.slice(1)) counts.set(quest.code, (counts.get(quest.code) ?? 0) + 1);
    }
    expect([...counts.entries()].sort()).toEqual(ROTATION.map((quest) => [quest.code, 2]).sort());
  });

  it('기준 주(2026-01-05)부터 센 순서대로 고른다', () => {
    expect(codes('2026-01-05')).toEqual([TICKET_5, ACTIVE_3_DAYS, HIGH_2].map((q) => q.code));
    expect(codes('2026-01-12')).toEqual([TICKET_5, ON_TIME_3, SUBTASK_5].map((q) => q.code));
    expect(codes('2026-12-07')).toEqual([TICKET_5, HIGH_2, ON_TIME_3].map((q) => q.code));
    // 기준 주 이전도 음수 인덱스 없이 이어진다
    expect(codes('2025-12-29')).toEqual([TICKET_5, SUBTASK_5, DOCUMENT_1].map((q) => q.code));
  });
});
