import type { ProjectStatus } from '@/features/project/constants/projectStatus.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { MilestoneDetail } from '@/features/milestone/types.ts';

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
  // 프로젝트 통계 정보
  progress: number;
  totalTickets: number; // 전체 티켓 수
  doneTickets: number; // 완료된 티켓 수
  totalMilestones: number; // 전체 마일스톤 수
  daysUntilDue: number | null; // 남은 일수 (null이면 마감일 없음)

  // 마일스톤 목록
  milestones: MilestoneDetail[];

  // 티켓 정보
  ticketSummary: TicketSummary;
  recentTickets: TicketInDetail[];
}

// 프로젝트 상세에서 표기용
export interface TicketSummary {
  statusCounts: Record<TicketStatus, number>; // 상태별 티켓 개수
  totalNonDoneTickets: number; // DONE 제외한 티켓 총 개수 (더보기 표시용)
}

// 프로젝트 상세
export interface TicketInDetail {
  id: string;
  title: string;
  status: TicketStatus;
}
