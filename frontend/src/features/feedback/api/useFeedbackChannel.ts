import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FeedbackChannel } from '@/features/feedback/types.ts';
import { api } from '@/lib/api.ts';

const channelKey = (projectId: number) =>
  ['feedbackChannel', projectId] as const;
const channelUrl = (projectId: number) =>
  `/projects/${projectId}/feedback-channel`;

export const useFeedbackChannel = (projectId: number) =>
  useQuery({
    queryKey: channelKey(projectId),
    queryFn: () => api.get<FeedbackChannel>(channelUrl(projectId)),
  });

export const useSetFeedbackEnabled = (projectId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      api.put<FeedbackChannel>(channelUrl(projectId), { enabled }),
    onSuccess: (channel) =>
      queryClient.setQueryData(channelKey(projectId), channel),
  });
};

export const useReissueFeedbackKey = (projectId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<FeedbackChannel>(`${channelUrl(projectId)}/key`),
    onSuccess: (channel) =>
      queryClient.setQueryData(channelKey(projectId), channel),
  });
};
