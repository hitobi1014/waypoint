import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

// 색에만 의존하지 않도록 상태/우선순위마다 고유 아이콘을 짝지운다
export const TICKET_STATUS_ICON: Record<TicketStatus, PixelIconName> = {
  BACKLOG: 'circle',
  TODO: 'square',
  IN_PROGRESS: 'play',
  REVIEW: 'eye',
  DONE: 'check',
};

export const TICKET_PRIORITY_ICON: Record<TicketPriority, PixelIconName> = {
  LOW: 'arrow-down',
  MEDIUM: 'level',
  HIGH: 'arrow-up',
  URGENT: 'zap',
};
