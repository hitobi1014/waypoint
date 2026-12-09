import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import type {
  TicketInDetail,
  TicketSummary,
} from '@/features/project/types.ts';
import { TicketStatusProgressBar } from '@/features/project/components/detail/TicketStatusProgressBar.tsx';
import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';
import { TicketLinkRow } from '@/features/ticket/components/TicketLinkRow.tsx';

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
          <PanelActionLink to={`/tickets?projectId=${id}`}>
            보드에서 보기
          </PanelActionLink>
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
              {recentTickets.map((ticket) => (
                <TicketLinkRow
                  key={ticket.id}
                  id={ticket.id}
                  title={ticket.title}
                  status={ticket.status}
                />
              ))}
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
