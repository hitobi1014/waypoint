import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
} from '@/features/ticket/constants/ticketStatus.ts';
import { TicketStatusBar } from '@/features/ticket/components/TicketStatusBar.tsx';
import type { TicketSummary } from '@/features/project/types.ts';

/**
 * 티켓 상태별 진행 바 및 통계 표시 컴포넌트
 * - 상단: 색상별 비율 프로그레스 바
 * - 하단: 상태별 개수 표시
 */
export const TicketStatusProgressBar = ({
  statusCounts,
}: Pick<TicketSummary, 'statusCounts'>) => {
  return (
    <div className="space-y-2">
      <TicketStatusBar statusCounts={statusCounts} />

      {/* 상태별 개수 표시 - 3열 그리드 */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        {TICKET_STATUS_VALUES.map((status) => {
          const config = TICKET_STATUS_CONFIG[status];
          const count = statusCounts[status];

          return (
            <div key={status} className="flex items-center justify-between">
              {/* 좌측: Dot + 라벨 */}
              <div className="flex items-center gap-1">
                <div
                  className={`h-2 w-2 rounded-full ${TICKET_STATUS_CONFIG[status].dotClassName}`}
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
