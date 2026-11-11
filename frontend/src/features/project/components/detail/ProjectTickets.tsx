import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { Link } from 'react-router-dom';
import type {
  TicketInDetail,
  TicketSummary,
} from '@/features/project/types.ts';
import { TicketStatusProgressBar } from '@/features/project/components/detail/TicketStatusProgressBar.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';

interface ProjectTicketsProps {
  id: number;
  totalTickets: number;
  ticketSummary: TicketSummary;
  recentTickets: TicketInDetail[];
}

export const ProjectTickets = ({
  id,
  totalTickets,
  ticketSummary,
  recentTickets,
}: ProjectTicketsProps) => {
  // 더 보기 개수 계산 (현재 보여주는 티켓 제외)
  const remainingTickets = totalTickets - recentTickets.length;

  return (
    <Card>
      <CardHeader className="border-b py-4">
        <span className="flex justify-between gap-2">
          <h2 className="font-semibold">티켓 ({totalTickets})</h2>
          <Link
            to={`/tickets?projectId=${id}`}
            className="hover:text-foreground text-tone-navy-ink flex cursor-pointer items-center gap-2 text-sm font-semibold"
          >
            보드에서 보기
          </Link>
        </span>
      </CardHeader>

      <CardContent className="p-0">
        {/* 티켓 상태별 진행 바 */}
        <div className="border-b p-4">
          <TicketStatusProgressBar statusCounts={ticketSummary.statusCounts} />
        </div>

        {/* 최근 티켓 리스트 */}
        <div className="space-y-2 pt-2">
          <h3 className="text-muted-foreground px-4 text-xs font-semibold">
            지금 볼 티켓
          </h3>

          {recentTickets.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-sm">
              아직 티켓이 없습니다
            </p>
          ) : (
            <div>
              {recentTickets.map((ticket) => {
                const statusConfig = TICKET_STATUS_CONFIG[ticket.status];
                return (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between gap-2 border-b px-4 py-2 last:border-b-0"
                  >
                    {/* 좌측: Dot + 제목 */}
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          'h-2 w-2 rounded-full',
                          statusConfig.dotClassName,
                        )}
                      />
                      <p className="text-sm">{ticket.title}</p>
                    </div>

                    {/* 우측: 상태 Badge */}
                    <CustomBadge
                      label={statusConfig.label}
                      className={statusConfig.badgeClassName}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 하단: N개 더 보기 */}
        {remainingTickets > 0 && (
          <div className="border-t py-2 text-center">
            <span className="text-muted-foreground hover:text-foreground cursor-pointer text-sm">
              {remainingTickets}개 더 보기 →
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
