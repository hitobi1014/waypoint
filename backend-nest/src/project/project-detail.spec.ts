import { describe, expect, it } from 'vitest';
import { daysUntilDue, isOverdue, progressPercent, sortMilestonesForDetail } from './project-detail.js';

describe('progressPercent', () => {
  it.each([
    [0, 0, 0],
    [0, 4, 0],
    [1, 3, 33], // 내림
    [2, 3, 66],
    [3, 3, 100],
    [1, 1, 100],
  ])('완료 %i / 전체 %i = %i%%', (done, total, expected) => {
    expect(progressPercent(done, total)).toBe(expected);
  });
});

describe('daysUntilDue', () => {
  it('마감일이 없으면 null', () => expect(daysUntilDue('2026-01-01', null)).toBeNull());
  it('마감 당일은 0', () => expect(daysUntilDue('2026-01-01', '2026-01-01')).toBe(0));
  it('남은 일수', () => expect(daysUntilDue('2026-01-01', '2026-01-11')).toBe(10));
  it('지났으면 음수', () => expect(daysUntilDue('2026-01-10', '2026-01-07')).toBe(-3));
  it('월, 연도, 윤일 경계를 넘어도 정확하다', () => {
    expect(daysUntilDue('2026-02-27', '2026-03-02')).toBe(3);
    expect(daysUntilDue('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysUntilDue('2025-12-31', '2026-01-01')).toBe(1);
  });
});

describe('isOverdue', () => {
  it('마감일이 오늘보다 앞이면 지연', () => expect(isOverdue('IN_PROGRESS', '2026-01-01', '2026-01-02')).toBe(true));
  it('마감 당일은 지연이 아니다', () => expect(isOverdue('PLANNED', '2026-01-02', '2026-01-02')).toBe(false));
  it('마감일이 없으면 지연이 아니다', () => expect(isOverdue('PLANNED', null, '2026-01-02')).toBe(false));
  it('완료된 마일스톤은 마감일이 지나도 지연이 아니다', () =>
    expect(isOverdue('DONE', '2025-01-01', '2026-01-02')).toBe(false));
});

describe('sortMilestonesForDetail', () => {
  const m = (id: number, status: 'PLANNED' | 'IN_PROGRESS' | 'DONE', dueDate: string | null) => ({
    id,
    status,
    dueDate,
  });

  it('진행 중, 예정, 완료 순이고 같은 상태 안에서는 마감일 순, 마감일이 없으면 마지막', () => {
    const sorted = sortMilestonesForDetail([
      m(1, 'DONE', '2026-01-01'),
      m(2, 'PLANNED', null),
      m(3, 'PLANNED', '2026-03-01'),
      m(4, 'IN_PROGRESS', null),
      m(5, 'IN_PROGRESS', '2026-05-01'),
      m(6, 'PLANNED', '2026-02-01'),
      m(7, 'IN_PROGRESS', '2026-04-01'),
    ]);
    expect(sorted.map((x) => x.id)).toEqual([7, 5, 4, 6, 3, 2, 1]);
  });

  it('같은 키는 입력 순서를 유지한다 (안정 정렬)', () => {
    const sorted = sortMilestonesForDetail([m(1, 'PLANNED', null), m(2, 'PLANNED', null), m(3, 'PLANNED', null)]);
    expect(sorted.map((x) => x.id)).toEqual([1, 2, 3]);
  });

  it('입력 배열을 바꾸지 않는다', () => {
    const input = [m(1, 'DONE', null), m(2, 'IN_PROGRESS', null)];
    sortMilestonesForDetail(input);
    expect(input.map((x) => x.id)).toEqual([1, 2]);
  });
});
