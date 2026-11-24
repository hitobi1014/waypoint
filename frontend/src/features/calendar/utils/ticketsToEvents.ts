import type { TicketListResponse } from '@/features/ticket/types.ts';
import type { EventInput } from '@fullcalendar/core';

export const ticketsToEvents = (
  tickets: TicketListResponse[],
): EventInput[] => {
  return tickets.flatMap((ticket) => {
    if (ticket.dueDate == null) return [];

    return [
      {
        id: String(ticket.id),
        title: ticket.title,
        start: ticket.dueDate,
        allDay: true,
        extendedProps: {
          ticketId: ticket.id,
          priority: ticket.priority,
          status: ticket.status,
          isSubtask: ticket.parentTicketId != null,
          parentTicketTitle: ticket.parentTicketTitle,
        },
      },
    ];
  });
};
