import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
} from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';
import { TicketStatusBar } from '@/features/ticket/components/TicketStatusBar.tsx';
import {
  countByStatus,
  getMainTickets,
} from '@/features/dashboard/utils/dashboardTickets.ts';

export const TicketStatusWidget = () => {
  const { data: tickets, isPending, isError, refetch } = useTickets();
  const mainTickets = getMainTickets(tickets ?? []);
  const statusCounts = countByStatus(mainTickets);

  return (
    <DashboardWidget
      title={'티켓 상태 분포'}
      isPending={isPending}
      isError={isError && tickets === undefined}
      onRetry={() => refetch()}
      isEmpty={mainTickets.length === 0}
      emptyMessage={'티켓이 없습니다.'}
      action={tickets && <p className="text-sm">전체 {mainTickets.length}건</p>}
    >
      <div className="mb-4">
        <TicketStatusBar statusCounts={statusCounts} />
      </div>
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
                  'size-2 shrink-0 rounded-full',
                  TICKET_STATUS_CONFIG[status].dotClassName,
                )}
              />
              <span>{TICKET_STATUS_CONFIG[status].label}</span>
            </div>
            <span className="font-semibold">{statusCounts[status]}</span>
          </li>
        ))}
      </ul>
    </DashboardWidget>
  );
};
