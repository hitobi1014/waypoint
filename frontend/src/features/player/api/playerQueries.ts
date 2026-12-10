import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  ActivityDay,
  ExpEvent,
  PlayerStats,
  UpdatePlayerSettingsRequest,
} from '@/features/player/types.ts';
import { api } from '@/lib/api.ts';

// 모든 게임화 쿼리는 'player' 로 시작한다: 한 번에 무효화할 수 있다
export const playerKeys = {
  all: ['player'] as const,
  stats: ['player', 'stats'] as const,
  activity: (weeks: number) => ['player', 'activity', weeks] as const,
  expEvents: (limit: number) => ['player', 'exp-events', limit] as const,
};

export const usePlayerStats = () => {
  return useQuery<PlayerStats>({
    queryKey: playerKeys.stats,
    queryFn: () => api.get<PlayerStats>('/player/stats'),
  });
};

export const useActivity = (weeks: number) => {
  return useQuery<ActivityDay[]>({
    queryKey: playerKeys.activity(weeks),
    queryFn: () =>
      api.get<ActivityDay[]>('/player/activity', { params: { weeks } }),
  });
};

export const useExpEvents = (limit = 20) => {
  return useQuery<ExpEvent[]>({
    queryKey: playerKeys.expEvents(limit),
    queryFn: () =>
      api.get<ExpEvent[]>('/player/exp-events', { params: { limit } }),
  });
};

export const useUpdatePlayerSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePlayerSettingsRequest) =>
      api.patch<PlayerStats>('/player/settings', data),
    // 응답이 바뀐 stats 전체이므로 다시 조회하지 않고 캐시에 넣는다
    onSuccess: async (stats) => {
      // 먼저 보낸 조회가 늦게 도착해 옛 값으로 덮지 않게 취소한다
      await queryClient.cancelQueries({ queryKey: playerKeys.stats });
      queryClient.setQueryData(playerKeys.stats, stats);
    },
  });
};

/**
 * EXP 가 바뀔 수 있는 저장(티켓 생성·수정·상태 변경, 마일스톤 수정)에 성공한 뒤 부른다.
 * 저장 응답에는 EXP 정보가 없으므로 다시 조회해야 한다.
 * await 하지 않는다: 폼 닫기나 화면 이동이 게임화 조회를 기다리면 안 된다.
 */
export const invalidatePlayer = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: playerKeys.all });
};
