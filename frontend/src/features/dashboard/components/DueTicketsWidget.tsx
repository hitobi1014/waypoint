import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { cn } from '@/lib/utils.ts';
import {
  TICKET_PRIORITY_CONFIG,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';
import { Badge } from '@/components/ui/badge.tsx';
import { ScrollArea } from '@/components/ui/scroll-area.tsx';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { formatDDayShort, getDaysUntil } from '@/utils/dateUtils.ts';
import { Link } from 'react-router-dom';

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

  const displayTickets: DueTicketItem[] = (tickets ?? [])
    .flatMap((t) => {
      if (t.dueDate == null || t.status === 'DONE' || t.parentTicketId != null)
        return [];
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
      {/* 행 높이 h-14 × 5 = max-h-70. 6번째부터는 스크롤 */}
      <ScrollArea viewportClassName="max-h-70">
        <ul className="pr-3">
          {displayTickets.map((item) => {
            const priorityConfig = TICKET_PRIORITY_CONFIG[item.priority];
            return (
              <li key={item.id} className="h-14 border-t">
                <Link
                  to={`/tickets/${item.id}`}
                  className="hover:bg-accent flex h-full items-center gap-3 rounded-md px-2"
                >
                  {/* D-Day */}
                  <Badge
                    className={cn(
                      'min-w-12 rounded-sm font-semibold',
                      getDDayClassName(item.daysLeft),
                    )}
                  >
                    {formatDDayShort(item.daysLeft)}
                  </Badge>
                  {/* 티켓 제목, 아래는 프로젝트명 */}
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium"
                      title={item.title}
                    >
                      {item.title}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {item.projectName}
                    </p>
                  </div>
                  {/* 티켓 우선순위 */}
                  <Badge className={priorityConfig.badgeClassName}>
                    {priorityConfig.label}
                  </Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </DashboardWidget>
  );
};
