import type { TicketListResponse } from '@/features/ticket/types.ts';

export const getMilestoneTickets = (
  tickets: TicketListResponse[],
  milestoneId: number,
) => {
  return tickets.filter((t) => t.milestoneId === milestoneId);
};
