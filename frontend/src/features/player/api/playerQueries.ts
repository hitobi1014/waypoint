import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  ActivityDay,
  ExpEvent,
  PlayerStats,
  UpdateEquipmentRequest,
  UpdatePlayerSettingsRequest,
} from '@/features/player/types.ts';
import { api } from '@/lib/api.ts';

// 모든 게임화 쿼리는 'player' 로 시작한다: 한 번에 무효화할 수 있다
export const playerKeys = {
  all: ['player'] as const,
  stats: ['player', 'stats'] as const,
  achievements: ['player', 'achievements'] as const,
  quests: ['player', 'quests'] as const,
  weekly: (weeks: number, judgedAt: number) =>
    ['player', 'weekly', weeks, judgedAt] as const,
  activity: (weeks: number) => ['player', 'activity', weeks] as const,
  expEvents: (limit: number) => ['player', 'exp-events', limit] as const,
};

export const playerStatsOptions = queryOptions({
  queryKey: playerKeys.stats,
  queryFn: () => api.get<PlayerStats>('/player/stats'),
});

export const usePlayerStats = () => useQuery(playerStatsOptions);

/** 화면에 보여준 레벨까지 확인 처리 */
export const useAckLevelUp = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (level: number) =>
      api.post<void>('/player/level-up/ack', { level }),
    // 그 사이 완료 취소로 레벨이 내려가면 400 이 온다. 알리지 않고 다시 조회만 한다
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: playerKeys.stats }),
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

export const useUpdateEquipment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateEquipmentRequest) =>
      api.put<PlayerStats>('/player/equipment', data),
    onSuccess: async (stats) => {
      await queryClient.cancelQueries({ queryKey: playerKeys.stats });
      queryClient.setQueryData(playerKeys.stats, stats);
    },
  });
};

/**
 * EXP 나 업적이 바뀔 수 있는 저장(티켓, 마일스톤, 프로젝트, 문서)에 성공한 뒤 부른다.
 * 저장 응답에는 게임화 정보가 없고, 업적은 조회할 때 판정되므로 다시 조회해야 한다.
 * await 하지 않는다: 폼 닫기나 화면 이동이 게임화 조회를 기다리면 안 된다.
 */
export const invalidatePlayer = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: playerKeys.all });
};
