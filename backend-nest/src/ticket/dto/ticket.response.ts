import type { LabelResponse } from '../../label/dto/label.response.js';
import type { TicketPriority, TicketRow, TicketStatus } from '../../db/schema/index.js';

export interface SubtaskSummaryResponse {
  id: number;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
}

export const toSubtaskSummary = (ticket: TicketRow): SubtaskSummaryResponse => ({
  id: ticket.id,
  title: ticket.title,
  status: ticket.status,
  priority: ticket.priority,
  dueDate: ticket.dueDate,
  position: ticket.position,
});

export interface TicketResponse {
  id: number;
  projectId: number;
  milestoneId: number | null;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  estimatedHours: number | null;
  externalRef: string | null;
  position: number;
  labels: LabelResponse[];
  /** 서브태스크일 때만 값이 있다. 서브태스크 자신의 응답에서는 subtasks 가 빈 배열이다 */
  parentTicketId: number | null;
  parentTicketTitle: string | null;
  subtasks: SubtaskSummaryResponse[];
  subtaskCount: number;
  doneSubtaskCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const toTicketResponse = (
  ticket: TicketRow,
  labels: LabelResponse[],
  parentTicketTitle: string | null = null,
  subtasks: SubtaskSummaryResponse[] = [],
): TicketResponse => ({
  id: ticket.id,
  projectId: ticket.projectId,
  milestoneId: ticket.milestoneId,
  title: ticket.title,
  description: ticket.description,
  status: ticket.status,
  priority: ticket.priority,
  dueDate: ticket.dueDate,
  estimatedHours: ticket.estimatedHours,
  externalRef: ticket.externalRef,
  position: ticket.position,
  labels,
  parentTicketId: ticket.parentTicketId,
  parentTicketTitle,
  subtasks,
  subtaskCount: subtasks.length,
  doneSubtaskCount: subtasks.filter((subtask) => subtask.status === 'DONE').length,
  createdAt: ticket.createdAt,
  updatedAt: ticket.updatedAt,
});

export interface TicketListResponse {
  id: number;
  projectId: number;
  projectName: string;
  milestoneId: number | null;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
  estimatedHours: number | null;
  updatedAt: Date;
  labels: LabelResponse[];
  /** 삭제된 마일스톤이면 null */
  milestoneTitle: string | null;
  subtaskCount: number;
  doneSubtaskCount: number;
  /** 서브태스크가 목록에 포함될 때(includeSubtasks=true)만 채워진다. 일반 티켓은 null */
  parentTicketId: number | null;
  parentTicketTitle: string | null;
  /** 부모의 마감일 (프론트의 드롭 가능 날짜 판단용). 일반 티켓이거나 부모에 마감일이 없으면 null */
  parentTicketDueDate: string | null;
}
