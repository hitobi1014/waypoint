import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTicketRequest,
  Ticket,
  TicketListResponse,
  UpdateTicketRequest,
  UpdateTicketStatusRequest,
} from '@/features/ticket/types.ts';
import { api } from '@/lib/api.ts';
import { invalidatePlayer } from '@/features/player/api/playerQueries.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';

// 서브태스크까지 함께 받는다. 일반 티켓만 쓰는 화면은 getMainTickets 로 거른다
export const useTickets = (projectId?: number) => {
  return useQuery<TicketListResponse[]>({
    queryKey: ['tickets', projectId],
    queryFn: async () => {
      return api.get<TicketListResponse[]>('/tickets', {
        params: { projectId, includeSubtasks: true },
      });
    },
  });
};

export const useTicket = (ticketId?: number) => {
  return useQuery<Ticket>({
    queryKey: ['tickets', 'detail', ticketId],
    queryFn: () => api.get<Ticket>(`/tickets/${ticketId}`),
    enabled: ticketId != null,
    // 폼 입력 중 백그라운드 refetch로 폼이 다시 마운트되어 입력값이 날아가는 것 방지
    refetchOnWindowFocus: false,
  });
};

export const useCreateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTicketRequest) =>
      api.post<Ticket>('/tickets', data),
    onSuccess: () => {
      // DONE 상태로 만들면 EXP 가 지급된다
      invalidatePlayer(queryClient);
      return queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};

export const useUpdateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketId,
      data,
    }: {
      ticketId: number;
      data: UpdateTicketRequest;
    }) => api.patch<Ticket>(`/tickets/${ticketId}`, data),
    onSuccess: async () => {
      invalidatePlayer(queryClient);
      // 열려 있는 패널의 상세는 즉시 refetch하지 않고(폼이 스켈레톤으로 바뀌는 깜빡임 방지)
      // stale 처리만 해서 다음에 열 때 새로 받는다
      queryClient.invalidateQueries({
        queryKey: ['tickets', 'detail'],
        refetchType: 'none',
      });
      await queryClient.invalidateQueries({
        queryKey: ['tickets'],
        predicate: (query) => query.queryKey[1] !== 'detail',
      });
    },
  });
};

export const useDeleteTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ticketId }: { ticketId: number }) =>
      api.delete(`/tickets/${ticketId}`),
    onSuccess: (_data, { ticketId }) => {
      // 상세 페이지가 열려 있으면 삭제된 티켓을 다시 조회하다 404(+재시도)로 이동이 지연되므로 먼저 캐시에서 제거
      queryClient.removeQueries({
        queryKey: ['tickets', 'detail', ticketId],
      });
      return queryClient.invalidateQueries({
        queryKey: ['tickets'],
      });
    },
  });
};

// 상태만 변경 (낙관적 업데이트). 칸반 드래그&드롭과 상세 화면에서 쓴다
export const useStatusUpdateTicket = (projectId?: number) => {
  const queryClient = useQueryClient();
  // useTickets의 queryKey와 정확히 같아야 캐시를 찾을 수 있다
  const listKey = ['tickets', projectId];

  return useMutation({
    mutationFn: ({
      ticketId,
      status,
    }: {
      ticketId: number;
      status: TicketStatus;
    }) =>
      // 서버가 @RequestBody(DTO)로 받으므로 문자열이 아니라 객체로 보낸다
      api.patch<void>(`/tickets/${ticketId}/status`, {
        status,
      } satisfies UpdateTicketStatusRequest),

    onMutate: async ({ ticketId, status }) => {
      // 진행 중인 목록 refetch가 낙관적 값을 덮어쓰지 않도록 취소
      await queryClient.cancelQueries({ queryKey: listKey });

      const previous = queryClient.getQueryData<TicketListResponse[]>(listKey);

      queryClient.setQueryData<TicketListResponse[]>(listKey, (old) =>
        old?.map((t) => (t.id === ticketId ? { ...t, status } : t)),
      );

      // 상세 화면도 바로 바뀌어야 한다
      const detailKey = ['tickets', 'detail', ticketId];
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previousDetail = queryClient.getQueryData<Ticket>(detailKey);
      queryClient.setQueryData<Ticket>(detailKey, (old) =>
        old ? { ...old, status } : old,
      );

      // onError에서 되돌릴 수 있도록 이전 값을 context로 반환
      return { previous, previousDetail };
    },

    onError: (_error, { ticketId }, context) => {
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(
          ['tickets', 'detail', ticketId],
          context.previousDetail,
        );
      }
    },

    // EXP 는 낙관적으로 올리지 않고 서버가 성공한 뒤에만 다시 조회한다
    onSuccess: () => invalidatePlayer(queryClient),

    // 성공/실패와 상관없이 서버 기준으로 다시 동기화
    onSettled: (_data, _error, { ticketId }) => {
      queryClient.invalidateQueries({
        queryKey: ['tickets', 'detail'],
        refetchType: 'none',
      });
      // 열려 있는 상세는 다시 받아 수정 시각까지 맞춘다
      queryClient.invalidateQueries({
        queryKey: ['tickets', 'detail', ticketId],
      });
      queryClient.invalidateQueries({
        queryKey: ['tickets'],
        predicate: (query) => query.queryKey[1] !== 'detail',
      });
    },
  });
};
