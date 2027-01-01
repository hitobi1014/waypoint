import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import type { Label } from '@/features/label/types.ts';

export interface Ticket {
  id: number;
  /** 화면에 보여 주는 번호 (WAY-12). 주소와 요청에는 id 를 쓴다 */
  key: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: number;
  milestoneId: number | null;
  dueDate: string | null; // ISO date string
  estimatedHours: number | null;
  externalRef: string | null;
  position: number;
  labels: Label[];
  // 서브태스크 (서브태스크 자신의 응답에서는 subtasks가 빈 배열)
  parentTicketId: number | null;
  parentTicketTitle: string | null;
  subtasks: SubtaskSummary[];
  subtaskCount: number;
  doneSubtaskCount: number;
  createdAt: string; // ISO datetime (UTC Instant)
  updatedAt: string;
}

// 부모 티켓 상세 응답에 포함되는 서브태스크 요약
export interface SubtaskSummary {
  id: number;
  /** 화면에 보여 주는 번호 (WAY-12). 주소와 요청에는 id 를 쓴다 */
  key: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
}

export interface TicketListResponse {
  id: number;
  /** 화면에 보여 주는 번호 (WAY-12). 주소와 요청에는 id 를 쓴다 */
  key: string;
  projectId: number;
  projectName: string;
  milestoneId: number | null;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
  // 리스트에 추가목록
  labels: Label[];
  milestoneTitle: string | null;
  estimatedHours: number | null;
  updatedAt: string;
  subtaskCount: number;
  doneSubtaskCount: number;
  // 서브태스크일 때만 있다: 부모 티켓 id, title
  parentTicketId: number | null;
  parentTicketTitle: string | null;
  parentTicketDueDate: string | null; // 'yyyy-MM-dd', 서브태스크 드롭 제한용
}

export interface CreateTicketRequest {
  title: string;
  description?: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: number;
  milestoneId?: number | null;
  dueDate?: string | null; // ISO 8601 (yyyy-MM-dd)
  estimatedHours?: number | null;
  labelIds?: number[]; // Label ID 배열
  parentTicketId?: number | null; // 서브태스크 생성 시 부모 (수정 요청에는 없음)
}

export type UpdateTicketRequest = Omit<
  CreateTicketRequest,
  'projectId' | 'parentTicketId'
> & {
  externalRef?: string | null; // PATCH 는 전체 교체라 기존 값을 함께 보낸다
};

// 상태만 변경 (PATCH /tickets/{id}/status)
export interface UpdateTicketStatusRequest {
  status: TicketStatus;
}

// 칸반보드 컬럼 타입
export interface KanbanColumn {
  status: TicketStatus;
  label: string;
  tickets: TicketListResponse[];
}

export interface TicketFilters {
  /** 제목 일부 또는 티켓 번호 */
  search: string;
  status: TicketStatus[];
  priority: TicketPriority[];
  label: number[];
}

export const EMPTY_TICKET_FILTERS: TicketFilters = {
  search: '',
  status: [],
  priority: [],
  label: [],
};
