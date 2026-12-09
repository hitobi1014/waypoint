import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';

interface TicketStatusCountListProps {
  statusCounts: Record<TicketStatus, number>;
}

export const TicketStatusCountList = ({
  statusCounts,
}: TicketStatusCountListProps) => {
  return (
    <ul>
      {TICKET_STATUS_VALUES.map((status) => (
        <li
          key={status}
          className="flex items-center justify-between border-t p-2"
        >
          <div className="flex items-center gap-x-2">
            <span
              aria-hidden
              className={cn(
                'size-2 shrink-0',
                TICKET_STATUS_CONFIG[status].dotClassName,
              )}
            />
            <span>{TICKET_STATUS_CONFIG[status].label}</span>
          </div>
          <span className="font-semibold">{statusCounts[status]}</span>
        </li>
      ))}
    </ul>
  );
};
