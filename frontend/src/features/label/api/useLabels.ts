import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Label, LabelRequest } from '@/features/label/types.ts';
import { mockLabels } from '@/features/label/mocks/labels.ts';
import { api } from '@/lib/api.ts';

export const useLabels = () => {
  return useQuery({
    queryKey: ['labels'],
    queryFn: async (): Promise<Label[]> => {
      // TODO 추후 api 연결후 변경 예정
      // return api.get<Label[]>('/labels');

      // 임시 mock 데이터 사용
      return mockLabels;
    },
  });
};

// 아래 mutation은 API 연동 전 껍데기 (실제로 저장되지 않음)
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
      // TODO API 연동: return api.patch<Label>(`/labels/${id}`, data);
      return { id, ...data } satisfies Label;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['labels'] }),
  });
};

export const useDeleteLabel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      // TODO API 연동: return api.delete(`/labels/${id}`);
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['labels'] }),
  });
};
