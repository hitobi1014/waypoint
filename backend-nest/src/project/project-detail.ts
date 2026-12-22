import type { MilestoneStatus } from '../db/schema/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtcMillis = (date: string): number => Date.parse(`${date}T00:00:00Z`);

/** 진행률(0~100). 완료 비율의 내림이고 티켓이 없으면 0 */
export function progressPercent(done: number, total: number): number {
  return total > 0 ? Math.floor((done * 100) / total) : 0;
}

/** 오늘부터 마감일까지 남은 일수. 마감 당일은 0, 지나면 음수, 마감일이 없으면 null */
export function daysUntilDue(today: string, dueDate: string | null): number | null {
  return dueDate === null ? null : Math.round((toUtcMillis(dueDate) - toUtcMillis(today)) / DAY_MS);
}

/** 완료(DONE)된 마일스톤은 마감일이 지나도 지연으로 보지 않는다 */
export function isOverdue(status: MilestoneStatus, dueDate: string | null, today: string): boolean {
  return status !== 'DONE' && dueDate !== null && dueDate < today;
}

const MILESTONE_ORDER: Record<MilestoneStatus, number> = { IN_PROGRESS: 0, PLANNED: 2, DONE: 3 };

/** 프로젝트 상세의 마일스톤 순서: 진행 중, 예정, 완료. 같은 상태 안에서는 마감일 순이고 마감일이 없으면 마지막 */
export function sortMilestonesForDetail<T extends { status: MilestoneStatus; dueDate: string | null }>(
  milestones: readonly T[],
): T[] {
  return [...milestones].sort((a, b) => {
    const byStatus = MILESTONE_ORDER[a.status] - MILESTONE_ORDER[b.status];
    if (byStatus !== 0) return byStatus;
    if (a.dueDate === b.dueDate) return 0;
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  });
}
