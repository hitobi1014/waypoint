import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';

export interface Milestone {
  id: number;
  projectId: number;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  startDate: string | null; // 'yyyy-MM-dd'
  dueDate: string | null; // 'yyyy-MM-dd'
  ticketCount: number;
  completedTicketCount: number;
  updatedAt: string; // ISO datetime
}

export interface CreateMilestoneRequest {
  projectId: number;
  title: string;
  description: string | null;
  startDate: string | null; // 'yyyy-MM-dd'
  dueDate: string | null; // 'yyyy-MM-dd'
}

export interface UpdateMilestoneRequest extends CreateMilestoneRequest {
  status: MilestoneStatus;
}

export interface MilestoneDetail {
  id: number;
  title: string;
  status: MilestoneStatus;
  startDate: string | null;
  dueDate: string | null;
  isOverdue: boolean; // 마감일 지났는지
  totalTickets: number; // 해당 마일스톤의 전체 티켓 수
  doneTickets: number; // 해당 마일스톤의 완료 티켓 수
}
