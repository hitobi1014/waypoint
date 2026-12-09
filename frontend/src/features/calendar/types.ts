import type { EventContentArg } from '@fullcalendar/core';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';

const CALENDAR_VIEWS = ['dayGridMonth', 'dayGridWeek', 'listWeek'] as const;
export type CalendarViewType = (typeof CALENDAR_VIEWS)[number];

export const isCalendarView = (v: unknown): v is CalendarViewType =>
  CALENDAR_VIEWS.includes(v as CalendarViewType);

export interface CalendarEventExtendedProps {
  ticketId: number;
  priority: TicketPriority;
  status: TicketStatus;
  milestoneId: number | null;
  isSubtask: boolean;
  parentTicketTitle: string | null;
  parentTicketDueDate: string | null;
}

export interface CalendarEventProps {
  arg: EventContentArg;
}

export interface UpdateTicketDueDateRequest {
  dueDate: string | null;
}
