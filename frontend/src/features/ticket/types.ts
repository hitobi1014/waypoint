import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import type { Label } from '@/features/label/types.ts';

export interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: string;
  projectName: string; // 칸반보드 카드에 표시용
  milestoneId: string | null;
  milestoneName: string | null;
  dueDate: string | null; // ISO date string
  estimatedHours: number | null;
  externalRef: string | null;
  position: number;
  labels: Label[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketRequest {
  title: string;
  description?: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: string;
  milestoneId?: string | null;
  dueDate?: string | null; // ISO 8601 (yyyy-MM-dd)
  estimatedHours?: number | null;
  labelIds?: string[]; // Label ID 배열
}

export interface UpdateTicketRequest extends CreateTicketRequest {
  id: string;
}

// 칸반보드 컬럼 타입
export interface KanbanColumn {
  status: TicketStatus;
  label: string;
  tickets: Ticket[];
}
