import { z } from 'zod';
import { cn } from '@/lib/utils.ts';

export const ticketPriority = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export const ticketPrioritySchema = z.enum(ticketPriority, {
  error: () => ({ message: '우선순위를 선택해주세요' }),
});
export type TicketPriority = z.infer<typeof ticketPrioritySchema>;

type PriorityConfig = { label: string; badgeClassName: string };

export const TICKET_PRIORITY_CONFIG: Record<TicketPriority, PriorityConfig> = {
  LOW: {
    label: '낮음',
    badgeClassName: cn('bg-tone-neutral text-tone-neutral-ink'),
  },
  MEDIUM: {
    label: '보통',
    badgeClassName: cn('bg-tone-navy text-tone-navy-ink'),
  },
  HIGH: {
    label: '높음',
    badgeClassName: cn('bg-tone-amber text-tone-amber-ink'),
  },
  URGENT: {
    label: '긴급',
    badgeClassName: cn('bg-tone-danger text-tone-danger-ink'),
  },
};

export const TICKET_PRIORITY_OPTIONS = Object.entries(
  TICKET_PRIORITY_CONFIG,
).map(([value, config]) => ({
  value: value as TicketPriority,
  label: config.label,
}));
