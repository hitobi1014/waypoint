import {
  TICKET_STATUS_CONFIG,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils.ts';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';

interface TicketLinkRowProps {
  id: number;
  title: string;
  status: TicketStatus;
}

export const TicketLinkRow = ({ id, title, status }: TicketLinkRowProps) => {
  const statusConfig = TICKET_STATUS_CONFIG[status];

  return (
    <Link
      to={`/tickets/${id}`}
      className="border-px-line hover:bg-accent flex min-h-12 items-center justify-between gap-2 border-b-2 border-dashed px-4 py-1 last:border-b-0"
    >
      {/* 좌측: Dot + 제목 */}
      <div className="flex min-w-0 items-center gap-2 truncate">
        <div className={cn('h-2 w-2 shrink-0', statusConfig.dotClassName)} />
        <p>{title}</p>
      </div>

      {/* 우측: 상태 Badge */}
      <PixelBadge status={status} />
    </Link>
  );
};
