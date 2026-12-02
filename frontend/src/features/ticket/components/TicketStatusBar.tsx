import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';

interface TicketStatusBarProps {
  statusCounts: Record<TicketStatus, number>;
}

export const TicketStatusBar = ({ statusCounts }: TicketStatusBarProps) => {
  // 전체 티켓 수 계산
  const totalTickets = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  // 각 상태별 비율 계산
  const getPercentage = (count: number) => {
    if (totalTickets === 0) return 0;
    return (count / totalTickets) * 100;
  };

  return (
    <div className="bg-muted flex h-2 w-full overflow-hidden rounded-full">
      {TICKET_STATUS_VALUES.map((status) => {
        const percentage = getPercentage(statusCounts[status]);
        if (percentage === 0) return null;

        return (
          <div
            key={status}
            aria-hidden
            className={TICKET_STATUS_CONFIG[status].dotClassName}
            style={{ width: `${percentage}%` }}
          />
        );
      })}
    </div>
  );
};
