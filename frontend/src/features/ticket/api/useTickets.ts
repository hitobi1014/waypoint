import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTicketRequest, Ticket } from '@/features/ticket/types.ts';
import { mockTickets } from '@/features/ticket/mocks/tickets.ts';
import { api } from '@/lib/api.ts';

export const useTickets = (projectId?: number) => {
  return useQuery<Ticket[]>({
    queryKey: ['tickets', projectId],
    queryFn: async () => {
      // TODO: api 구현 예정

      // Mock 데이터 필터링
      if (projectId) {
        return mockTickets.filter((ticket) => ticket.projectId === projectId);
      }
      return mockTickets;
    },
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
