import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Achievement } from '@/features/achievement/types.ts';
import { playerKeys } from '@/features/player/api/playerQueries.ts';
import { api } from '@/lib/api.ts';

/** 16개, 순서는 서버가 정한다. 키가 'player' 로 시작해 저장 후 함께 무효화된다 */
export const useAchievements = () =>
  useQuery({
    queryKey: playerKeys.achievements,
    queryFn: () => api.get<Achievement[]>('/player/achievements'),
  });

/** 알림으로 보여준 업적을 확인 처리 */
export const useAckAchievements = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codes: string[]) =>
      api.post<void>('/player/achievements/ack', { codes }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: playerKeys.stats }),
  });
};
