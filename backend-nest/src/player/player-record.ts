import { toServiceDate } from '../common/constant/time-zones.js';
import type { ExpEventRow } from '../db/schema/index.js';
import { calculateStreak, type Streak } from './streak-calculator.js';

/**
 * 유효한 이력에서 계산한 기록. DB 에 저장하지 않는다.
 * 날짜를 보는 항목(연속)은 소급분을 뺀다. (업적 판정용 항목은 업적 이슈에서 추가한다)
 */
export interface PlayerRecord {
  totalExp: number;
  /** 서브태스크 제외, 소급 포함 */
  ticketCount: number;
  streak: Streak;
}

export function buildRecord(activeEvents: readonly ExpEventRow[], today: string): PlayerRecord {
  // 티켓·서브태스크를 실제로 완료한 날 (서울)
  const completedDates = new Set(
    activeEvents
      .filter((event) => (event.sourceType === 'TICKET' || event.sourceType === 'SUBTASK') && !event.backfilled)
      .map((event) => toServiceDate(event.awardedAt)),
  );
  return {
    totalExp: activeEvents.reduce((sum, event) => sum + event.amount, 0),
    ticketCount: activeEvents.filter((event) => event.sourceType === 'TICKET').length,
    streak: calculateStreak(completedDates, today),
  };
}
