import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CloudAccount,
  CloudAccountRequest,
  CloudOverview,
  CloudUsage,
  CloudUsageRequest,
} from '@/features/cloud/types.ts';
import { api } from '@/lib/api.ts';

const CLOUD_KEY = ['cloud'];

export const useCloud = () =>
  useQuery({
    queryKey: CLOUD_KEY,
    queryFn: () => api.get<CloudOverview>('/cloud'),
  });

const useCloudMutation = <T, R>(mutationFn: (variables: T) => Promise<R>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLOUD_KEY }),
  });
};

/** id 가 있으면 수정, 없으면 생성 */
interface Save<T> {
  id?: number;
  data: T;
}

export const useSaveCloudAccount = () =>
  useCloudMutation(({ id, data }: Save<CloudAccountRequest>) =>
    id
      ? api.patch<CloudAccount>(`/cloud/accounts/${id}`, data)
      : api.post<CloudAccount>('/cloud/accounts', data),
  );

export const useDeleteCloudAccount = () =>
  useCloudMutation((id: number) => api.delete(`/cloud/accounts/${id}`));

export const useSaveCloudUsage = () =>
  useCloudMutation(({ id, data }: Save<CloudUsageRequest>) =>
    id
      ? api.patch<CloudUsage>(`/cloud/usages/${id}`, data)
      : api.post<CloudUsage>('/cloud/usages', data),
  );

export const useDeleteCloudUsage = () =>
  useCloudMutation((id: number) => api.delete(`/cloud/usages/${id}`));
