import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { FeedbackStatus } from '@/features/feedback/constants/feedback.ts';
import type {
  Feedback,
  FeedbackCounts,
  FeedbackPage,
  NewFeedbackCount,
} from '@/features/feedback/types.ts';
import { api } from '@/lib/api.ts';

const feedbackKeys = {
  all: ['feedback'] as const,
  list: (projectId: number, status: FeedbackStatus | null) =>
    ['feedback', 'list', projectId, status] as const,
  newCounts: ['feedback', 'newCounts'] as const,
  counts: (projectId: number) => ['feedback', 'counts', projectId] as const,
};

/** 최근에 받은 것부터 나눠 읽는다. status 가 null 이면 전체 */
export const useFeedbackList = (
  projectId: number,
  status: FeedbackStatus | null,
) =>
  useInfiniteQuery({
    queryKey: feedbackKeys.list(projectId, status),
    queryFn: ({ pageParam }) =>
      api.get<FeedbackPage>('/feedback', {
        params: {
          projectId,
          status: status ?? undefined,
          before: pageParam ?? undefined,
        },
      }),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextBefore,
    // 의견은 앱에서 들어오므로 화면을 열 때마다 새로 읽는다
    staleTime: 0,
  });

export const useFeedbackCounts = (projectId: number) =>
  useQuery({
    queryKey: feedbackKeys.counts(projectId),
    queryFn: () =>
      api.get<FeedbackCounts>('/feedback/counts', { params: { projectId } }),
    staleTime: 0,
  });

/** 모든 프로젝트의 새 의견 수. 메뉴와 프로젝트 목록의 알림에 쓴다 */
export const useNewFeedbackCounts = () => {
  const { data = [] } = useQuery({
    queryKey: feedbackKeys.newCounts,
    queryFn: () => api.get<NewFeedbackCount[]>('/feedback/new-counts'),
    // 의견은 앱에서 들어오므로 화면으로 돌아올 때와, 보고 있는 동안 5분마다 새로 읽는다
    staleTime: 0,
    refetchInterval: 1000 * 60 * 5,
  });
  return {
    total: data.reduce((sum, { total }) => sum + total, 0),
    byProject: new Map(data.map(({ projectId, total }) => [projectId, total])),
  };
};

const useInvalidateFeedback = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: feedbackKeys.all });
};

export const useUpdateFeedbackStatus = () => {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: FeedbackStatus }) =>
      api.patch<Feedback>(`/feedback/${id}/status`, { status }),
    onSuccess: invalidate,
  });
};

export const useCreateFeedbackTicket = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: ({ id, title }: { id: number; title: string }) =>
      api.post<Feedback>(`/feedback/${id}/ticket`, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      return invalidate();
    },
  });
};

export const useDeleteFeedback = () => {
  const invalidate = useInvalidateFeedback();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/feedback/${id}`),
    onSuccess: invalidate,
  });
};

/** 로그인 쿠키로 읽는 사진 주소 (img 에 그대로 쓴다) */
export const feedbackPhotoUrl = (id: number) => `/api/feedback/${id}/photo`;
