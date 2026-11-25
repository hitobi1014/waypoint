const CALENDAR_VIEWS = ['dayGridMonth', 'dayGridWeek'] as const;
export type CalendarViewType = (typeof CALENDAR_VIEWS)[number];

export const isCalendarView = (v: unknown): v is CalendarViewType =>
  CALENDAR_VIEWS.includes(v as CalendarViewType);
