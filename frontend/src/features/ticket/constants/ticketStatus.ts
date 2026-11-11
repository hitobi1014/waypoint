import { z } from 'zod';
import { cn } from '@/lib/utils.ts';

export const TICKET_STATUS_VALUES = [
  'BACKLOG',
  'TODO',
  'IN_PROGRESS',
  'REVIEW',
  'DONE',
] as const;

export const ticketStatusSchema = z.enum(TICKET_STATUS_VALUES, {
  error: () => ({ message: '상태를 선택해주세요' }),
});

export type TicketStatus = z.infer<typeof ticketStatusSchema>;

type TicketStatusConfig = {
  label: string;
  badgeClassName: string;
  dotClassName?: string;
};

export const TICKET_STATUS_CONFIG: Record<TicketStatus, TicketStatusConfig> = {
  BACKLOG: {
    label: 'Backlog',
    badgeClassName: cn('bg-tone-neutral text-tone-neutral-ink'),
    dotClassName: cn('bg-tone-neutral-solid'),
  },
  TODO: {
    label: 'Todo',
    badgeClassName: cn('bg-tone-navy text-tone-navy-ink'),
    dotClassName: cn('bg-tone-navy-solid'),
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClassName: cn('bg-tone-khaki text-tone-khaki-ink'),
    dotClassName: cn('bg-tone-khaki-solid'),
  },
  REVIEW: {
    label: 'Review',
    badgeClassName: cn('bg-tone-slate text-tone-slate-ink'),
    dotClassName: cn('bg-tone-slate-solid'),
  },
  DONE: {
    label: 'Done',
    badgeClassName: cn('bg-tone-olive text-tone-olive-ink'),
    dotClassName: cn('bg-tone-olive-solid'),
  },
};

export const TICKET_STATUS_OPTIONS = Object.entries(TICKET_STATUS_CONFIG).map(
  ([value, config]) => ({ value: value as TicketStatus, label: config.label }),
);
