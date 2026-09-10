import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

export interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  projectId: string;
  projectName: string; // 칸반보드 카드에 표시용
  dueDate: string | null; // ISO date string
  createdAt: string;
  updatedAt: string;
}

// 칸반보드 컬럼 타입
export interface KanbanColumn {
  status: TicketStatus;
  label: string;
  tickets: Ticket[];
}
