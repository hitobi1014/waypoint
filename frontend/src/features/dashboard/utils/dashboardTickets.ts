import type { TicketListResponse } from '@/features/ticket/types.ts';
import {
  TICKET_STATUS_VALUES,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';

export const getMainTickets = (tickets: TicketListResponse[]) => {
  return tickets.filter((t) => t.parentTicketId == null);
};

// 상태별 개수. 티켓이 없는 상태도 0으로 채워 모든 키가 존재하도록 보장한다
export const countByStatus = (
  tickets: TicketListResponse[],
): Record<TicketStatus, number> => {
  const counts = Object.fromEntries(
    TICKET_STATUS_VALUES.map((s) => [s, 0]),
  ) as Record<TicketStatus, number>;
  tickets.forEach((t) => {
    counts[t.status] += 1;
  });
  return counts;
};
