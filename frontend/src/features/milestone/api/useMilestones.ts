import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateMilestoneRequest,
  Milestone,
  UpdateMilestoneRequest,
} from '@/features/milestone/types.ts';

// TODO 추후 api 연결 후 삭제 (오늘 = 2026-10-16 기준)
const getMockMilestones = (projectId: number): Milestone[] => [
  {
    id: 1,
    projectId,
    title: '디자인 시스템 정리',
    description: '색상, 간격, 컴포넌트 규칙을 문서화한다.',
    status: 'IN_PROGRESS',
    startDate: '2026-09-15',
    dueDate: '2026-10-05',
    ticketCount: 6,
    completedTicketCount: 2,
    updatedAt: '2026-10-09T21:30:00',
  },
  {
    id: 2,
    projectId,
    title: 'MVP 기능 개발',
    description:
      '프로젝트 CRUD, 티켓 보드, 마일스톤 뷰까지 핵심 기능을 완성한다. 인증은 이 마일스톤 범위에 포함하지 않는다.',
    status: 'IN_PROGRESS',
    startDate: '2026-10-01',
    dueDate: '2026-11-01',
    ticketCount: 8,
    completedTicketCount: 5,
    updatedAt: '2026-10-10T04:06:00',
  },
  {
    id: 3,
    projectId,
    title: 'UI/UX 개선',
    description: null,
    status: 'PLANNED',
    startDate: '2026-11-01',
    dueDate: '2026-11-16',
    ticketCount: 5,
    completedTicketCount: 0,
    updatedAt: '2026-10-08T15:20:00',
  },
  {
    id: 4,
    projectId,
    title: 'GitHub 연동',
    description:
      'OAuth 로그인 이후 저장소 연동과 커밋/PR 활동 로그를 티켓에 연결한다. 이슈 양방향 동기화는 다음 단계로 미룬다. 토큰 저장 방식과 만료 처리 정책을 먼저 정하고 시작해야 한다. (긴 설명 처리 확인용)',
    status: 'PLANNED',
    startDate: null,
    dueDate: '2026-12-20',
    ticketCount: 0,
    completedTicketCount: 0,
    updatedAt: '2026-10-05T09:12:00',
  },
  {
    id: 5,
    projectId,
    title: '아이디어 백로그',
    description: null,
    status: 'PLANNED',
    startDate: null,
    dueDate: null,
    ticketCount: 0,
    completedTicketCount: 0,
    updatedAt: '2026-09-30T11:00:00',
  },
  {
    id: 6,
    projectId,
    title: '보안 점검',
    description: '의존성 취약점 점검과 권한 설정을 확인한다.',
    status: 'PLANNED',
    startDate: '2026-09-01',
    dueDate: '2026-10-01',
    ticketCount: 3,
    completedTicketCount: 0,
    updatedAt: '2026-09-28T10:00:00',
  },
  {
    id: 7,
    projectId,
    title: '성능 최적화',
    description:
      '목록 조회 쿼리 개선과 번들 크기 축소. 완료 후 측정 결과를 문서로 정리했다.',
    status: 'DONE',
    startDate: '2026-09-20',
    dueDate: '2026-10-10',
    ticketCount: 4,
    completedTicketCount: 4,
    updatedAt: '2026-10-10T18:40:00',
  },
];

export const useMilestones = (projectId: number | undefined) => {
  return useQuery({
    queryKey: ['milestones', projectId],
    queryFn: async (): Promise<Milestone[]> => {
      // TODO 추후 api 연결 후 변경 예정
      // return api.get<Milestone[]>(`/projects/${projectId}/milestones`);
      return getMockMilestones(projectId as number);
    },
    enabled: !!projectId,
  });
};

export const useCreateMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMilestoneRequest) => {
      // TODO 추후 api 연결 후 변경 예정
      // return api.post<Milestone>(`/projects/${data.projectId}/milestones`, data);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['milestones', variables.projectId],
      });
    },
  });
};

export const useUpdateMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: UpdateMilestoneRequest;
    }) => {
      // TODO 추후 api 연결 후 변경 예정
      // return api.put<Milestone>(`/milestones/${id}`, data);
      return { id, ...data };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['milestones', variables.data.projectId],
      });
    },
  });
};
