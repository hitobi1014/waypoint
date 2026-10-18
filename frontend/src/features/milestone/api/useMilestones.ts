import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateMilestoneRequest,
  Milestone,
  UpdateMilestoneRequest,
} from '@/features/milestone/types.ts';
import { api } from '@/lib/api.ts';

export const useMilestones = (projectId: number | undefined) => {
  return useQuery({
    queryKey: ['milestones', projectId],
    queryFn: async (): Promise<Milestone[]> => {
      return api.get<Milestone[]>(`/milestones?projectId=${projectId}`);
    },
    enabled: !!projectId,
  });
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
