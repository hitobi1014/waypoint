import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  TICKET_PRIORITY_ICON,
  TICKET_STATUS_ICON,
} from '@/components/pixel/ticketIcons.ts';
import { cn } from '@/lib/utils.ts';
import {
  TICKET_STATUS_CONFIG,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import {
  TICKET_PRIORITY_CONFIG,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';

type PixelBadgeProps = { className?: string; children?: ReactNode } & (
  | { status: TicketStatus; priority?: never }
  | { priority: TicketPriority; status?: never }
);

/** 티켓 상태/우선순위 뱃지: 색 + 아이콘 + 라벨 세트 */
export function PixelBadge({
  status,
  priority,
  className,
  children,
}: PixelBadgeProps) {
  const config = status
    ? TICKET_STATUS_CONFIG[status]
    : TICKET_PRIORITY_CONFIG[priority!];
  const icon = status
    ? TICKET_STATUS_ICON[status]
    : TICKET_PRIORITY_ICON[priority!];

  return (
    <Badge className={cn(config.badgeClassName, className)}>
      <PixelIcon name={icon} className="size-4" />
      {config.label}
      {children}
    </Badge>
  );
}
