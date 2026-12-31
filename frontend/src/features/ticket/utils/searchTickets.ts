import type { TicketListResponse } from '@/features/ticket/types.ts';

/** 제목에 검색어가 들어 있거나, 티켓 ID 가 검색어와 같은 티켓. ID 는 `209`, `#209` 둘 다 된다 */
export const searchTickets = (
  tickets: TicketListResponse[],
  search: string,
) => {
  const keyword = search.trim().toLowerCase();
  if (keyword === '') return tickets;

  const ticketId = /^#?\d+$/.test(keyword)
    ? Number(keyword.replace('#', ''))
    : null;
  return tickets.filter(
    (ticket) =>
      ticket.id === ticketId || ticket.title.toLowerCase().includes(keyword),
  );
};
