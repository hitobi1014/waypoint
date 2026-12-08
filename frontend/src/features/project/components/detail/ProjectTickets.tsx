import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { Link } from 'react-router-dom';
import type {
  TicketInDetail,
  TicketSummary,
} from '@/features/project/types.ts';
import { TicketStatusProgressBar } from '@/features/project/components/detail/TicketStatusProgressBar.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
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
      <CardHeader className="border-px-line border-b-2 py-4">
        <span className="flex justify-between gap-2">
          <h2 className="text-primary">티켓 ({totalTickets})</h2>
          <Link
            to={`/tickets?projectId=${id}`}
            className="hover:text-foreground text-tone-navy-ink flex cursor-pointer items-center gap-2"
          >
            보드에서 보기
          </Link>
        </span>
      </CardHeader>

      <CardContent className="p-0">
        {/* 티켓 상태별 진행 바 */}
        <div className="border-px-line border-b-2 p-4">
          <TicketStatusProgressBar statusCounts={ticketSummary.statusCounts} />
        </div>

        {/* 최근 티켓 리스트 */}
        <div className="space-y-2 pt-2">
          <h3 className="text-muted-foreground px-4">지금 볼 티켓</h3>

          {recentTickets.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center">
              아직 티켓이 없습니다
            </p>
          ) : (
            <div>
              {recentTickets.map((ticket) => {
                const statusConfig = TICKET_STATUS_CONFIG[ticket.status];
                return (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
                    className="border-px-line hover:bg-accent flex items-center justify-between gap-2 border-b-2 border-dashed px-4 py-2 last:border-b-0"
                  >
                    {/* 좌측: Dot + 제목 */}
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          'h-2 w-2 shrink-0',
                          statusConfig.dotClassName,
                        )}
                      />
                      <p>{ticket.title}</p>
                    </div>

                    {/* 우측: 상태 Badge */}
                    <PixelBadge status={ticket.status} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* 하단: N개 더 보기 */}
        {remainingTickets > 0 && (
          <div className="border-px-line border-t-2 py-2 text-center">
            <span className="text-muted-foreground hover:text-foreground cursor-pointer">
              {remainingTickets}개 더 보기 →
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
