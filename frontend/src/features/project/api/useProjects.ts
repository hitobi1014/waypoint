import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  Project,
  ProjectDetail,
  ProjectListItem,
} from '@/features/project/types.ts';
import type { CreateProjectSchema } from '@/features/project/schemas/projectSchema.ts';
import { api } from '@/lib/api';

export function useProjects() {
  return useQuery<ProjectListItem[]>({
    queryKey: ['projects'],
    queryFn: () => api.get<ProjectListItem[]>('/projects'),
  });
}

/**
 * D-day 계산 (마감일까지 남은 일수)
 * TODO mock 데이터 삭제시 함께 삭제 예정 -> 서버에서 계산해서 내려줌
 */
function calculateDaysUntilDue(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * 프로젝트 상세 조회 (서버 응답 + Mock 데이터 합성)
 */
export function useProject(id: string | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: ['projects', id],
    queryFn: async () => {
      // 1. 서버에서 기본 정보 조회
      const project = await api.get<Project>(`/projects/${id}`);

      // 2. Mock 마일스톤 데이터
      const mockMilestones: ProjectDetail['milestones'] = [
        {
          id: 'milestones-1',
          title: 'MVP 기능 개발',
          status: 'IN_PROGRESS',
          startDate: '2026-10-01T00:00:00.000Z',
          dueDate: '2026-10-31T23:59:59.999Z',
          isOverdue: false,
          totalTickets: 8,
          doneTickets: 5,
        },
        {
          id: 'milestones-2',
          title: 'UI/UX 개선',
          status: 'PLANNED',
          startDate: '2026-11-01T00:00:00.000Z',
          dueDate: '2026-11-15T23:59:59.999Z',
          isOverdue: false,
          totalTickets: 5,
          doneTickets: 0,
        },
        {
          id: 'milestones-3',
          title: '성능 최적화',
          status: 'DONE',
          startDate: '2026-09-01T00:00:00.000Z',
          dueDate: '2026-09-30T23:59:59.999Z',
          isOverdue: false,
          totalTickets: 4,
          doneTickets: 4,
        },
      ];

      // 3. Mock 최근 티켓 데이터 (최대 5개)
      const mockRecentTickets: ProjectDetail['recentTickets'] = [
        { id: 'ticket-1', title: '새로고침 시 면넨 내용 유실', status: 'TODO' },
        {
          id: 'ticket-2',
          title: '드래그 정렬 버그 수정',
          status: 'IN_PROGRESS',
        },
        { id: 'ticket-3', title: '티켓 생성에 마크다운 지원 추가', status: 'TODO' },
        {
          id: 'ticket-4',
          title: '워낙 캘린더 통기가 API 연동',
          status: 'BACKLOG',
        },
        { id: 'ticket-5', title: '추진 간만 이메일 발송 설정', status: 'BACKLOG' },
      ];

      // 4. Mock 티켓 통계
      const mockTicketSummary: ProjectDetail['ticketSummary'] = {
        statusCounts: {
          BACKLOG: 2,
          TODO: 2,
          IN_PROGRESS: 1,
          REVIEW: 0,
          DONE: 11,
        },
        totalNonDoneTickets: 5, // BACKLOG + TODO + IN_PROGRESS + REVIEW
      };

      // 5. 통계 계산
      const totalTickets = Object.values(mockTicketSummary.statusCounts).reduce(
        (sum, count) => sum + count,
        0,
      );
      const doneTickets = mockTicketSummary.statusCounts.DONE;
      const progress =
        totalTickets > 0 ? Math.round((doneTickets / totalTickets) * 100) : 0;

      // 6. ProjectDetail 합성
      const projectDetail: ProjectDetail = {
        ...project,
        progress,
        totalTickets,
        doneTickets,
        totalMilestones: mockMilestones.length,
        daysUntilDue: project.dueDate
          ? calculateDaysUntilDue(project.dueDate)
          : null,
        milestones: mockMilestones,
        ticketSummary: mockTicketSummary,
        recentTickets: mockRecentTickets,
      };

      return projectDetail;
    },
    enabled: !!id,
  });
}

/**
 * 프로젝트 생성 API
 */
export async function createProject(
  data: CreateProjectSchema,
): Promise<Project> {
  return api.post<Project>('/projects', {
    name: data.name,
    startDate: data.startDate?.toISOString(),
    dueDate: data.dueDate?.toISOString(),
    description: data.description,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 수정 API
 */
export async function updateProject(
  id: string,
  data: CreateProjectSchema,
): Promise<Project> {
  return api.put<Project>(`/projects/${id}`, {
    name: data.name,
    startDate: data.startDate?.toISOString(),
    dueDate: data.dueDate?.toISOString(),
    description: data.description,
    status: data.status,
    repoUrl: data.repoUrl,
    repoOwner: data.repoOwner,
    repoName: data.repoName,
  });
}

/**
 * 프로젝트 삭제 API
 */
export async function deleteProject(id: string): Promise<void> {
  return api.delete<void>(`/projects/${id}`);
}

/**
 * 프로젝트 생성 Mutation Hook
 */
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * 프로젝트 수정 Mutation Hook
 */
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateProjectSchema }) =>
      updateProject(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * 프로젝트 삭제 Mutation Hook
 */
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
