/*
  1. 상태, 우선순위 length 0이면 pass 아니면 includes로 결과 조회
  2. 라벨 -> OR (AND는 현재 필요없음)
  모든 필터간 결합은 AND로
   */
import type { TicketListResponse } from '@/features/ticket/types.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

export const filterTickets = (
  tickets: TicketListResponse[],
  status: TicketStatus[] = [],
  priority: TicketPriority[] = [],
  labels: number[] = [],
) =>
  tickets.filter((ticket) => {
    const matchStatus = status.length === 0 || status.includes(ticket.status);
    const matchPriority =
      priority.length === 0 || priority.includes(ticket.priority);
    const matchLabels =
      labels.length === 0 || ticket.labels.some((l) => labels.includes(l.id));

    return matchStatus && matchPriority && matchLabels;
  });
