import { describe, expect, it } from 'vitest';
import { TICKET_PRIORITIES } from '../db/schema/index.js';
import { ticketExp } from './exp-policy.js';

describe('EXP 지급액 규칙', () => {
  const dueDate = '2026-12-10';
  /** 서울 2026-12-10 12:00 */
  const noon = new Date('2026-12-10T03:00:00Z');

  it('우선순위별 기본 지급액 (마감일 없음)', () => {
    const amounts = Object.fromEntries(TICKET_PRIORITIES.map((p) => [p, ticketExp(false, p, null, noon)]));
    expect(amounts).toEqual({ LOW: 10, MEDIUM: 20, HIGH: 30, URGENT: 50 });
  });

  it('기한 내 완료는 20% 추가', () => {
    expect(TICKET_PRIORITIES.map((p) => ticketExp(false, p, dueDate, noon))).toEqual([12, 24, 36, 60]);
  });

  it('서브태스크는 우선순위와 무관하게 5, 기한 내 6', () => {
    for (const priority of TICKET_PRIORITIES) {
      expect(ticketExp(true, priority, null, noon)).toBe(5);
      expect(ticketExp(true, priority, dueDate, noon)).toBe(6);
    }
  });

  it('마감 판단은 서울 자정 기준이다 (UTC 날짜가 아니다)', () => {
    // 서울 12/10 23:59:59 = UTC 12/10 14:59:59
    const lastSecond = new Date('2026-12-10T14:59:59Z');
    // 서울 12/11 00:00:00 = UTC 12/10 15:00:00 (UTC 날짜는 아직 마감일이다)
    const nextDay = new Date('2026-12-10T15:00:00Z');

    expect(ticketExp(false, 'MEDIUM', dueDate, lastSecond)).toBe(24);
    expect(ticketExp(false, 'MEDIUM', dueDate, nextDay)).toBe(20);
  });
});
