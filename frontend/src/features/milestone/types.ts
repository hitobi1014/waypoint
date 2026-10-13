import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';

export interface Milestone {
  id: string;
  name: string;
  projectId: string;
}

export interface MilestoneDetail {
  id: string;
  title: string;
  status: MilestoneStatus;
  startDate: string | null;
  dueDate: string | null;
  isOverdue: boolean; // 마감일 지났는지
  totalTickets: number; // 해당 마일스톤의 전체 티켓 수
  doneTickets: number; // 해당 마일스톤의 완료 티켓 수
}
