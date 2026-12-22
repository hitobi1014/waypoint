import type { MilestoneRow, MilestoneStatus } from '../../db/schema/index.js';

export interface MilestoneResponse {
  id: number;
  projectId: number;
  title: string;
  description: string | null;
  startDate: string | null;
  dueDate: string | null;
  status: MilestoneStatus;
  updatedAt: Date;
  /** 마일스톤에 속한 전체 티켓 수 (서브태스크 제외) */
  totalTickets: number;
  /** 그중 완료(DONE) 티켓 수 */
  doneTickets: number;
}

/**
 * 티켓 수는 마일스톤 행에 없는 집계 값이라 호출하는 쪽(서비스)이 반드시 넘긴다.
 * 기본값을 두면 집계를 빠뜨려도 0으로 나가므로 두지 않는다.
 */
export const toMilestoneResponse = (
  milestone: MilestoneRow,
  counts: { total: number; done: number },
): MilestoneResponse => ({
  id: milestone.id,
  projectId: milestone.projectId,
  title: milestone.title,
  description: milestone.description,
  startDate: milestone.startDate,
  dueDate: milestone.dueDate,
  status: milestone.status,
  updatedAt: milestone.updatedAt,
  totalTickets: counts.total,
  doneTickets: counts.done,
});
