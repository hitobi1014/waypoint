import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { playerKeys } from '@/features/player/api/playerQueries.ts';
import type { WeekRecord, WeeklyQuests } from '@/features/quest/types.ts';
import { api } from '@/lib/api.ts';

/** 이번 주 퀘스트. 조회할 때 서버가 판정하고 보상을 지급한다 */
export const useWeeklyQuests = () =>
  useQuery({
    queryKey: playerKeys.quests,
    queryFn: () => api.get<WeeklyQuests>('/player/quests'),
  });

/**
 * 주간 기록. 이 API 는 판정하지 않으므로 퀘스트를 받은 뒤에 부른다.
 * judgedAt(퀘스트를 받은 시각)이 키에 있어, 퀘스트를 새로 받으면 기록도 다시 받는다.
 */
export const useWeeklyRecords = (weeks: number, judgedAt: number) =>
  useQuery({
    queryKey: playerKeys.weekly(weeks, judgedAt),
    queryFn: () =>
      api.get<WeekRecord[]>('/player/weekly', { params: { weeks } }),
    enabled: judgedAt > 0,
    placeholderData: keepPreviousData,
  });

export const useAckQuests = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: number[]) =>
      api.post<void>('/player/quests/ack', { ids }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: playerKeys.stats }),
  });
};
