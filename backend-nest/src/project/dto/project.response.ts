import type { MilestoneStatus, ProjectRow, ProjectStatus, TicketStatus } from '../../db/schema/index.js';

export interface ProjectResponse {
  id: number;
  /** 티켓 번호 앞에 붙는 영문 3글자 */
  key: string;
  name: string;
  startDate: string | null;
  dueDate: string | null;
  description: string | null;
  status: ProjectStatus;
  repoUrl: string | null;
  repoOwner: string | null;
  repoName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const toProjectResponse = (project: ProjectRow): ProjectResponse => ({
  id: project.id,
  key: project.key,
  name: project.name,
  startDate: project.startDate,
  dueDate: project.dueDate,
  description: project.description,
  status: project.status,
  repoUrl: project.repoUrl,
  repoOwner: project.repoOwner,
  repoName: project.repoName,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

export interface ProjectListResponse {
  id: number;
  key: string;
  name: string;
  status: ProjectStatus;
  updatedAt: Date;
  /** 0~100 */
  progress: number;
  milestoneCount: number;
  ticketCount: number;
}

export interface ProjectStatistics {
  /** 진행률 (0~100) */
  progress: number;
  totalTickets: number;
  doneTickets: number;
  totalMilestones: number;
  /** 삭제되지 않은 문서 수 */
  totalDocuments: number;
  /** 남은 일수. 마감일이 없으면 null */
  daysUntilDue: number | null;
}

export interface MilestoneInDetail {
  id: number;
  title: string;
  status: MilestoneStatus;
  startDate: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  totalTickets: number;
  doneTickets: number;
}

export interface ProjectDetailResponse extends ProjectResponse {
  statistics: ProjectStatistics;
  milestones: MilestoneInDetail[];
  ticketSummary: {
    /** 모든 상태를 포함한다 (티켓이 없는 상태는 0) */
    statusCounts: Record<TicketStatus, number>;
    /** DONE 제외 티켓 수 (더보기 표시용) */
    totalNonDoneTickets: number;
  };
  recentTickets: Array<{ id: number; title: string; status: TicketStatus }>;
}
