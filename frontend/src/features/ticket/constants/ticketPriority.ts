import { z } from 'zod';
import { cn } from '@/lib/utils.ts';

export const ticketPriority = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export const ticketPrioritySchema = z.enum(ticketPriority, {
  error: () => ({ message: '우선순위를 선택해주세요' }),
});
export type TicketPriority = z.infer<typeof ticketPrioritySchema>;

type PriorityConfig = { label: string; badgeClassName: string };

export const TICKET_PRIORITY_CONFIG: Record<TicketPriority, PriorityConfig> = {
  LOW: { label: '낮음', badgeClassName: cn('bg-slate-100 text-slate-800') },
  MEDIUM: { label: '보통', badgeClassName: cn('bg-blue-100 text-blue-800') },
  HIGH: { label: '높음', badgeClassName: cn('bg-orange-100 text-orange-800') },
  URGENT: { label: '긴급', badgeClassName: cn('bg-red-100 text-red-800') },
};

export const TICKET_PRIORITY_OPTIONS = Object.entries(
  TICKET_PRIORITY_CONFIG,
).map(([value, config]) => ({
  value: value as TicketPriority,
  label: config.label,
}));
