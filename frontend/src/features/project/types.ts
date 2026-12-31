import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';
import type { ProjectStatus } from '@/features/project/constants/projectStatus.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { MilestoneDetail } from '@/features/milestone/types.ts';

/**
 * 프로젝트 목록 조회용 타입
 * - 프로젝트 목록 페이지에서 사용
 * - 간략한 정보만 포함
 */
export interface ProjectListItem {
  /** 프로젝트 ID */
  id: number;
  /** 티켓 번호 앞에 붙는 영문 3글자 (WAY) */
  key: string;
  /** 프로젝트 이름 */
  name: string;
  /** 프로젝트 상태 (ACTIVE, ON_HOLD, COMPLETED, ARCHIVED, PLANNING) */
  status: ProjectStatus;
  /** 최종 수정 일시 (ISO 8601 형식) */
  updatedAt: string;
  /** 진행률 (0~100) */
  progress: number;
  /** 마일스톤 개수 */
  milestoneCount: number;
  /** 티켓 개수 */
  ticketCount: number;
}

/**
 * 프로젝트 기본 정보 타입
 * - 프로젝트 생성/수정 후 응답
 * - 백엔드 Project 엔티티와 대응
 */
export interface Project {
  /** 프로젝트 ID */
  id: number;
  /** 티켓 번호 앞에 붙는 영문 3글자 (WAY) */
  key: string;
  /** 프로젝트 이름 */
  name: string;
  /** 프로젝트 상태 */
  status: ProjectStatus;
  /** 시작일 (yyyy-MM-dd, 없으면 null) */
  startDate: string | null;
  /** 마감일 (yyyy-MM-dd, 없으면 null) */
  dueDate: string | null;
  /** 프로젝트 설명 */
  description: string | null;
  /** GitHub 저장소 URL */
  repoUrl: string | null;
  /** GitHub 저장소 소유자 */
  repoOwner: string | null;
  /** GitHub 저장소 이름 */
  repoName: string | null;
  /** 생성 일시 (ISO 8601 형식) */
  createdAt: string;
  /** 최종 수정 일시 (ISO 8601 형식) */
  updatedAt: string;
}

/**
 * 프로젝트 통계 정보 (서브태스크 제외 기준)
 */
export interface ProjectStatistics {
  /** 진행률 (0~100 정수) */
  progress: number;
  /** 전체 티켓 수 */
  totalTickets: number;
  /** 완료된 티켓 수 (DONE 상태) */
  doneTickets: number;
  /** 전체 마일스톤 수 */
  totalMilestones: number;
  /** 삭제되지 않은 문서 수 */
  totalDocuments: number;
  /** 마감일까지 남은 일수 (0: 당일, 음수: 지난 일수, null: 마감일 없음) */
  daysUntilDue: number | null;
}

/**
 * 프로젝트 상세 정보 타입
 * - 프로젝트 상세 페이지에서 사용
 * - 기본 프로젝트 정보 + 통계 + 마일스톤 + 티켓 정보 포함
 */
export interface ProjectDetail extends Project {
  /** 프로젝트 통계 정보 */
  statistics: ProjectStatistics;

  // 마일스톤 목록
  /** 프로젝트에 속한 마일스톤 목록 */
  milestones: MilestoneDetail[];

  // 티켓 정보
  /** 티켓 상태별 통계 정보 */
  ticketSummary: TicketSummary;
  /** 최근 티켓 목록 (최대 5개) */
  recentTickets: TicketInDetail[];
}

/**
 * 티켓 상태별 통계 정보
 * - 프로젝트 상세 페이지에서 티켓 현황 표시용
 */
export interface TicketSummary {
  /** 상태별 티켓 개수 (BACKLOG, TODO, IN_PROGRESS, REVIEW, DONE) */
  statusCounts: Record<TicketStatus, number>;
  /** DONE 제외한 티켓 총 개수 (더보기 링크 표시 여부 판단용) */
  totalNonDoneTickets: number;
}

/**
 * 프로젝트 상세 페이지의 최근 티켓 정보
 * - 간략한 티켓 정보만 포함
 */
export interface TicketInDetail {
  /** 티켓 ID */
  id: number;
  /** 티켓 제목 */
  title: string;
  /** 티켓 상태 */
  status: TicketStatus;
}

/**
 * 통계 카드 컴포넌트 Props
 * - 프로젝트 상세 페이지 상단 통계 카드에서 사용
 */
export interface StatCardProps {
  /** 통계 항목 레이블 (예: "진행률", "티켓", "마일스톤") */
  label: string;
  /** 표시할 값 */
  value: string;
  /** 값 뒤에 표시할 단위 (예: "개", "%") */
  suffix?: string;
  /** 값에 적용할 추가 Tailwind 클래스 (예: text-destructive) */
  valueClassName?: string;
  /** 스테이터스창 아이콘 */
  icon?: PixelIconName;
  /** 아이콘에 적용할 추가 Tailwind 클래스 */
  iconClassName?: string;
}
