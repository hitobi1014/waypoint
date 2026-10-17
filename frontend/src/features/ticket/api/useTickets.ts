import { useQuery } from '@tanstack/react-query';
import type { Ticket } from '@/features/ticket/types.ts';
import { mockTickets } from '@/features/ticket/mocks/tickets.ts';

export function useTickets(projectId?: number) {
  return useQuery<Ticket[]>({
    queryKey: ['tickets', projectId],
    queryFn: async () => {
      // TODO: 실제 API 구현 시 fetch로 교체
      // const url = projectId
      //   ? `${import.meta.env.VITE_API_BASE_URL}/tickets?projectId=${projectId}`
      //   : `${import.meta.env.VITE_API_BASE_URL}/tickets`;
      // const response = await fetch(url);
      // return response.json();

      // Mock 데이터 필터링
      if (projectId) {
        return mockTickets.filter((ticket) => ticket.projectId === projectId);
      }
      return mockTickets;
    },
  });
}
