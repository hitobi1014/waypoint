import type { TicketListResponse } from '@/features/ticket/types.ts';

export const getMainTickets = (tickets: TicketListResponse[]) => {
  return tickets.filter((t) => t.parentTicketId == null);
};
