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
  projectName: string; // 칸반보드 카드에 표시용
  milestoneId: number | null;
  milestoneName: string | null;
  dueDate: string | null; // ISO date string
  estimatedHours: number | null;
  externalRef: string | null;
  position: number;
  labels: Label[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketListResponse {
  id: number;
  projectId: number;
  milestoneId: number | null;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  position: number;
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

export interface UpdateTicketRequest extends CreateTicketRequest {
  id: number;
}

// 칸반보드 컬럼 타입
export interface KanbanColumn {
  status: TicketStatus;
  label: string;
  tickets: TicketListResponse[];
}
