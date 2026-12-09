import { DashboardWidget } from '@/features/dashboard/components/DashboardWidget.tsx';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { TicketStatusBar } from '@/features/ticket/components/TicketStatusBar.tsx';
import { getMainTickets } from '@/features/dashboard/utils/dashboardTickets.ts';
import { countByStatus } from '@/features/ticket/utils/countByStatus.ts';
import { TicketStatusCountList } from '@/features/ticket/components/TicketStatusCountList.tsx';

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
      <TicketStatusCountList statusCounts={statusCounts} />
    </DashboardWidget>
  );
};
