import type { LabelResponse } from '../../label/dto/label.response.js';
import type { TicketPriority, TicketRow, TicketStatus } from '../../db/schema/index.js';

/** 티켓 번호. 예: `WAY-12` */
export const ticketKey = (projectKey: string, ticket: Pick<TicketRow, 'number'>): string =>
  `${projectKey}-${ticket.number}`;

export interface SubtaskSummaryResponse {
  id: number;
  key: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
}

export const toSubtaskSummary = (ticket: TicketRow, projectKey: string): SubtaskSummaryResponse => ({
  id: ticket.id,
  key: ticketKey(projectKey, ticket),
  title: ticket.title,
  status: ticket.status,
  priority: ticket.priority,
  dueDate: ticket.dueDate,
  position: ticket.position,
});

export interface TicketResponse {
  id: number;
  /** 화면에 보여 주는 번호 (`WAY-12`). 주소와 요청에는 `id` 를 쓴다 */
  key: string;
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
  projectKey: string,
  labels: LabelResponse[],
  parentTicketTitle: string | null = null,
  subtasks: SubtaskSummaryResponse[] = [],
): TicketResponse => ({
  id: ticket.id,
  key: ticketKey(projectKey, ticket),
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
  /** 화면에 보여 주는 번호 (`WAY-12`). 주소와 요청에는 `id` 를 쓴다 */
  key: string;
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
