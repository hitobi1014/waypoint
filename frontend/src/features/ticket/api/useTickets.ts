import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTicketRequest,
  Ticket,
  TicketListResponse,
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

export const useCreateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTicketRequest) =>
      api.post<Ticket>('/tickets', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tickets'] }),
  });
};
