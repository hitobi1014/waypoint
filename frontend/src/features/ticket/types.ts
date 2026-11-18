import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import type { Label } from '@/features/label/types.ts';

export interface Ticket {
  id: number;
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
  // 상세 응답에 추가 예정 (백엔드 반영 전에는 없을 수 있어 optional)
  createdAt?: string; // ISO datetime
  updatedAt?: string; // ISO datetime
}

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
  // 리스트에 추가목록
  labels: Label[];
  milestoneTitle: string | null;
  estimatedHours: number | null;
  updatedAt: string;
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
}

export type UpdateTicketRequest = Omit<CreateTicketRequest, 'projectId'>;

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
  status: TicketStatus[];
  priority: TicketPriority[];
  label: number[];
}

export const EMPTY_TICKET_FILTERS: TicketFilters = {
  status: [],
  priority: [],
  label: [],
};
