import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTicketRequest,
  Ticket,
  TicketListResponse,
  UpdateTicketRequest,
} from '@/features/ticket/types.ts';
import { api } from '@/lib/api.ts';

export const useTickets = (projectId?: number) => {
  return useQuery<TicketListResponse[]>({
    queryKey: ['tickets', projectId],
    queryFn: async () => {
      return api.get<TicketListResponse[]>('/tickets', {
        params: projectId ? { projectId } : undefined,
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tickets'] }),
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
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['tickets'],
      }),
  });
};
