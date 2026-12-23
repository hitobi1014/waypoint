import { toServiceDate } from '../common/constant/time-zones.js';
import type { TicketPriority } from '../db/schema/index.js';

/** 지급액 규칙 */
export const SUBTASK_EXP = 5;
export const MILESTONE_EXP = 50;

const ON_TIME_BONUS_PERCENT = 20;

const BASE_EXP: Record<TicketPriority, number> = { LOW: 10, MEDIUM: 20, HIGH: 30, URGENT: 50 };

/**
 * 티켓/서브태스크 완료 지급액.
 * 완료 "날짜"는 서버 시간대가 아니라 서울 기준이며, 마감일 당일까지 보너스를 준다.
 */
export function ticketExp(
  isSubtask: boolean,
  priority: TicketPriority,
  dueDate: string | null,
  completedAt: Date,
): number {
  const base = isSubtask ? SUBTASK_EXP : BASE_EXP[priority];
  return isOnTime(dueDate, completedAt) ? base + Math.floor((base * ON_TIME_BONUS_PERCENT) / 100) : base;
}

/** 마감일이 있고 서울 기준 완료 날짜가 마감일 이내인지 (`yyyy-MM-dd` 는 문자열 순서가 날짜 순서다) */
export function isOnTime(dueDate: string | null, completedAt: Date): boolean {
  return dueDate !== null && toServiceDate(completedAt) <= dueDate;
}
