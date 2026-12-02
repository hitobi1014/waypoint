import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { Link } from 'react-router-dom';
import {
  TicketRow,
  TicketRowList,
} from '@/features/dashboard/components/TicketRow.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { cn } from '@/lib/utils.ts';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import {
  TICKET_STATUS_CONFIG,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import { getMainTickets } from '@/features/dashboard/utils/dashboardTickets.ts';

interface InProgressTicketItem {
  id: number;
  title: string;
  projectName: string;
  status: TicketStatus;
  updatedAt: string;
}

const IN_PROGRESS_STATUSES: TicketStatus[] = ['IN_PROGRESS', 'REVIEW'];

export const InProgressWidget = () => {
  const { data: tickets, isPending, isError, refetch } = useTickets();

  const displayTickets: InProgressTicketItem[] = getMainTickets(tickets ?? [])
    .filter((t) => IN_PROGRESS_STATUSES.includes(t.status))
    .map((t) => ({
      id: t.id,
      title: t.title,
      projectName: t.projectName,
      status: t.status,
      updatedAt: t.updatedAt,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)); //  업데이트순

  return (
    <DashboardWidget
      title={'진행 중인 티켓'}
      isPending={isPending}
      isError={isError && tickets === undefined}
      onRetry={() => refetch()}
      isEmpty={displayTickets.length === 0}
      emptyMessage={'진행 중인 티켓이 없습니다.'}
      action={
        <Link to="/tickets" className="text-primary text-sm">
          전체 보기
        </Link>
      }
    >
      <TicketRowList>
        {displayTickets.map((item) => {
          const config = TICKET_STATUS_CONFIG[item.status];
          return (
            <TicketRow
              key={item.id}
              ticketId={item.id}
              title={item.title}
              projectName={item.projectName}
              leading={
                <span
                  aria-hidden
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    config.dotClassName,
                  )}
                />
              }
              trailing={
                <Badge className={config.badgeClassName}>{config.label}</Badge>
              }
            />
          );
        })}
      </TicketRowList>
    </DashboardWidget>
  );
};
