import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Label, LabelRequest } from '@/features/label/types.ts';
import { api } from '@/lib/api.ts';

export const useLabels = () => {
  return useQuery({
    queryKey: ['labels'],
    queryFn: async (): Promise<Label[]> => {
      return api.get<Label[]>('/labels');
    },
  });
};

export const useCreateLabel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LabelRequest) => {
      return api.post<Label>('/labels', data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['labels'] }),
  });
};

export const useUpdateLabel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: LabelRequest }) => {
      return api.patch<Label>(`/labels/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      return queryClient.invalidateQueries({ queryKey: ['labels'] });
    },
  });
};

export const useDeleteLabel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      return api.delete(`/labels/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      return queryClient.invalidateQueries({ queryKey: ['labels'] });
    },
  });
};
