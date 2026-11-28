import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  CreateMilestoneRequest,
  Milestone,
  UpdateMilestoneRequest,
} from '@/features/milestone/types.ts';
import { api } from '@/lib/api.ts';

// 여러 프로젝트를 한 번에 조회하는 곳(useQueries)에서도 같은 키와 캐시를 쓰도록 분리
export const milestonesQueryOptions = (projectId: number | undefined) =>
  queryOptions({
    queryKey: ['milestones', projectId],
    queryFn: async (): Promise<Milestone[]> => {
      return api.get<Milestone[]>(`/milestones?projectId=${projectId}`);
    },
    enabled: !!projectId,
  });

export const useMilestones = (projectId: number | undefined) => {
  return useQuery(milestonesQueryOptions(projectId));
};

export const useCreateMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMilestoneRequest) => {
      return api.post<Milestone>(`/milestones`, data);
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
      return api.patch<Milestone>(`/milestones/${id}`, data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['milestones', variables.data.projectId],
      });
    },
  });
};

export const useDeleteMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id }: { id: number; projectId: number }) => {
      return api.delete(`/milestones/${id}`);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['milestones', variables.projectId],
      });
    },
  });
};
