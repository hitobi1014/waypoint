import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';

interface TicketStatusProgressBarProps {
  statusCounts: Record<TicketStatus, number>;
}

/**
 * 티켓 상태별 진행 바 및 통계 표시 컴포넌트
 * - 상단: 색상별 비율 프로그레스 바
 * - 하단: 상태별 개수 표시
 */
export const TicketStatusProgressBar = ({
  statusCounts,
}: TicketStatusProgressBarProps) => {
  // 전체 티켓 수 계산
  const totalTickets = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  // 고정된 순서로 상태 정의
  const orderedStatuses: TicketStatus[] = [
    'BACKLOG',
    'TODO',
    'IN_PROGRESS',
    'REVIEW',
    'DONE',
  ];

  // 각 상태별 비율 계산
  const getPercentage = (count: number) => {
    if (totalTickets === 0) return 0;
    return (count / totalTickets) * 100;
  };

  // 상태별 색상 매핑 (프로그레스 바용)
  const progressBarColors: Record<TicketStatus, string> = {
    BACKLOG: 'bg-tone-neutral-solid',
    TODO: 'bg-tone-navy-solid',
    IN_PROGRESS: 'bg-tone-khaki-solid',
    REVIEW: 'bg-tone-slate-solid',
    DONE: 'bg-tone-olive-solid',
  };

  return (
    <div className="space-y-2">
      {/* 진행 바 */}
      <div className="bg-muted flex h-2 w-full overflow-hidden rounded-full">
        {orderedStatuses.map((status) => {
          const percentage = getPercentage(statusCounts[status]);
          if (percentage === 0) return null;

          return (
            <div
              key={status}
              className={progressBarColors[status]}
              style={{ width: `${percentage}%` }}
            />
          );
        })}
      </div>

      {/* 상태별 개수 표시 - 3열 그리드 */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        {orderedStatuses.map((status) => {
          const config = TICKET_STATUS_CONFIG[status];
          const count = statusCounts[status];

          return (
            <div key={status} className="flex items-center justify-between">
              {/* 좌측: Dot + 라벨 */}
              <div className="flex items-center gap-1">
                <div
                  className={`h-2 w-2 rounded-full ${progressBarColors[status]}`}
                />
                <span className="text-muted-foreground">{config.label}</span>
              </div>
              {/* 우측: 개수 */}
              <span className="font-semibold">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
