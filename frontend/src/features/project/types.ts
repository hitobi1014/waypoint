import type { ProjectStatus } from '@/features/project/constants/projectStatus.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  progress: number; // 0-100
  milestoneCount: number;
  ticketCount: number;
  updatedAt: string; // ISO date string
}

// 상세 페이지용
export interface ProjectDetail extends Project {
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  tickets: ProjectTicketSummary[];
}

export interface ProjectTicketSummary {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
}
