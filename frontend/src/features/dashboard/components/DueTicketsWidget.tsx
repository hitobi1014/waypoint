import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { cn } from '@/lib/utils.ts';
import {
  TICKET_PRIORITY_CONFIG,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';
import { Badge } from '@/components/ui/badge.tsx';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { formatDDayShort, getDaysUntil } from '@/utils/dateUtils.ts';
import { Link } from 'react-router-dom';
import {
  TicketRow,
  TicketRowList,
} from '@/features/dashboard/components/TicketRow.tsx';
import { getMainTickets } from '@/features/dashboard/utils/dashboardTickets.ts';

interface DueTicketItem {
  id: number;
  title: string;
  projectName: string;
  priority: TicketPriority;
  daysLeft: number; // 음수: 지연, 0: 오늘, 양수: 남음
}

// D+N(지연): danger, 오늘: amber, D-N(예정): neutral
const getDDayClassName = (daysLeft: number) => {
  if (daysLeft < 0) return 'bg-tone-danger text-tone-danger-ink';
  if (daysLeft === 0) return 'bg-tone-amber text-tone-amber-ink';
  return 'bg-tone-neutral text-tone-neutral-ink';
};

export const DueTicketsWidget = () => {
  const { data: tickets, isPending, isError, refetch } = useTickets();

  const displayTickets: DueTicketItem[] = getMainTickets(tickets ?? [])
    .flatMap((t) => {
      if (t.dueDate == null || t.status === 'DONE') return [];
      const daysLeft = getDaysUntil(t.dueDate);
      if (daysLeft > 7) return [];

      return [
        {
          id: t.id,
          title: t.title,
          projectName: t.projectName,
          priority: t.priority,
          daysLeft,
        },
      ];
    })
    .sort((a, b) => a.daysLeft - b.daysLeft); // 지연, 임박순

  return (
    <DashboardWidget
      title={'마감 임박 • 지연'}
      isPending={isPending}
      isError={isError && tickets === undefined}
      onRetry={() => refetch()}
      isEmpty={displayTickets.length === 0}
      emptyMessage={'7일 안에 마감되는 티켓이 없습니다.'}
      action={
        <Link to="/calendar" className="text-primary text-sm">
          캘린더 보기
        </Link>
      }
    >
      <TicketRowList>
        {displayTickets.map((item) => {
          const priorityConfig = TICKET_PRIORITY_CONFIG[item.priority];
          return (
            <TicketRow
              key={item.id}
              ticketId={item.id}
              title={item.title}
              projectName={item.projectName}
              leading={
                <Badge
                  className={cn(
                    'min-w-12 rounded-sm font-semibold',
                    getDDayClassName(item.daysLeft),
                  )}
                >
                  {formatDDayShort(item.daysLeft)}
                </Badge>
              }
              trailing={
                <Badge className={priorityConfig.badgeClassName}>
                  {priorityConfig.label}
                </Badge>
              }
            />
          );
        })}
      </TicketRowList>
    </DashboardWidget>
  );
};
