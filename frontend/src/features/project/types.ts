import type { ProjectStatus } from '@/features/project/constants/projectStatus.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

// 목록 조회용
export interface ProjectListItem {
  id: string;
  name: string;
  status: ProjectStatus;
  updatedAt: string;
  progress: number;
  milestoneCount: number;
  ticketCount: number;
}

// 생성 / 수정 시 기본 응답
export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  startDate: string | null;
  dueDate: string | null;
  description: string | null;
  repoUrl: string | null;
  repoOwner: string | null;
  repoName: string | null;
  createdAt: string;
  updatedAt: string;
}

// 상세 조회 / 수정 후 응답
export interface ProjectDetail extends Project {
  progress: number;
  milestoneCount: number;
  ticketCount: number;
  completedTicketCount: number;
}

// 티켓 요약 (별도 API 요청)
export interface ProjectTicketSummary {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
}
