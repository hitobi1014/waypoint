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
    label: '백로그',
    badgeClassName: cn('bg-slate-100 text-slate-800'),
    dotClassName: cn('bg-slate-800'),
  },
  TODO: {
    label: '할 일',
    badgeClassName: cn('bg-blue-100 text-blue-800'),
    dotClassName: cn('bg-blue-800'),
  },
  IN_PROGRESS: {
    label: '진행 중',
    badgeClassName: cn('bg-blue-100 text-blue-800'),
    dotClassName: cn('bg-blue-800'),
  },
  REVIEW: {
    label: '리뷰',
    badgeClassName: cn('bg-purple-100 text-purple-800'),
    dotClassName: cn('bg-purple-800'),
  },
  DONE: {
    label: '완료',
    badgeClassName: cn('bg-green-100 text-green-800'),
    dotClassName: cn('bg-green-800'),
  },
};

export const TICKET_STATUS_OPTIONS = Object.entries(TICKET_STATUS_CONFIG).map(
  ([value, config]) => ({ value: value as TicketStatus, label: config.label }),
);
