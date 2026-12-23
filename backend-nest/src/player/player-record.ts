import { toServiceDate } from '../common/constant/time-zones.js';
import type { ExpEventRow } from '../db/schema/index.js';
import { calculateStreak, dayOfWeek, type Streak } from './streak-calculator.js';

/**
 * 유효한 이력에서 계산한 기록. DB 에 저장하지 않는다.
 * 날짜·시각을 보는 항목(연속, 기한 내, 주말, 심야)은 소급분을 뺀다.
 */
export interface PlayerRecord {
  totalExp: number;
  /** 서브태스크 제외, 소급 포함 */
  ticketCount: number;
  milestoneCount: number;
  urgentCount: number;
  onTimeCount: number;
  weekendCount: number;
  nightCount: number;
  streak: Streak;
}

/** 심야는 서울 00:00~04:59 */
const NIGHT_END_HOUR = 5;
/** 서울은 일광절약시간이 없어 고정 오프셋(+9)으로 시각을 구한다 */
const SEOUL_OFFSET_MS = 9 * 3_600_000;
const seoulHour = (instant: Date): number => new Date(instant.getTime() + SEOUL_OFFSET_MS).getUTCHours();

export function buildRecord(activeEvents: readonly ExpEventRow[], today: string): PlayerRecord {
  // 티켓·서브태스크를 실제로 완료한 것 (소급분 제외)
  const completions = activeEvents.filter(
    (event) => (event.sourceType === 'TICKET' || event.sourceType === 'SUBTASK') && !event.backfilled,
  );
  const completedDates = completions.map((event) => toServiceDate(event.awardedAt));
  return {
    totalExp: activeEvents.reduce((sum, event) => sum + event.amount, 0),
    ticketCount: activeEvents.filter((event) => event.sourceType === 'TICKET').length,
    milestoneCount: activeEvents.filter((event) => event.sourceType === 'MILESTONE').length,
    urgentCount: activeEvents.filter((event) => event.sourceType === 'TICKET' && event.priority === 'URGENT').length,
    onTimeCount: completions.filter((event) => event.onTime).length,
    weekendCount: completedDates.filter((date) => dayOfWeek(date) === 0 || dayOfWeek(date) === 6).length,
    nightCount: completions.filter((event) => seoulHour(event.awardedAt) < NIGHT_END_HOUR).length,
    streak: calculateStreak(new Set(completedDates), today),
  };
}
