import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PanelActionLink } from '@/components/pixel/PanelActionLink.tsx';
import type { Milestone } from '@/features/milestone/types.ts';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { TicketLinkRow } from '@/features/ticket/components/TicketLinkRow.tsx';
import { getMilestoneTickets } from '@/features/milestone/utils/milestoneTickets.ts';

interface MilestoneTicketsProps {
  milestone: Milestone;
}
export const MilestoneTickets = ({ milestone }: MilestoneTicketsProps) => {
  const { data: tickets, isLoading, isError } = useTickets(milestone.projectId);
  // 완료된 티켓은 아래로 보내서 지금 볼 티켓이 위에 오게 한다 (sort는 순서를 유지한다)
  const displayTickets =
    tickets &&
    getMilestoneTickets(tickets, milestone.id).sort(
      (a, b) => Number(a.status === 'DONE') - Number(b.status === 'DONE'),
    );

  const renderContent = () => {
    if (isLoading) {
      return <p className="text-muted-foreground p-4">티켓 불러오는 중...</p>;
    }

    if (isError) {
      return (
        <PixelState
          className="p-4"
          state="error"
          title="티켓을 불러오지 못했습니다."
        />
      );
    }

    if (displayTickets == null || displayTickets.length === 0) {
      return (
        <PixelState className="p-4" state="empty" title="티켓이 없습니다." />
      );
    }

    return (
      <div>
        {displayTickets.map((ticket) => (
          <TicketLinkRow
            key={ticket.id}
            id={ticket.id}
            title={ticket.title}
            status={ticket.status}
          />
        ))}
      </div>
    );
  };

  return (
    <PixelPanel
      title={`연결된 티켓 (${displayTickets?.length ?? 0})`}
      actions={
        <PanelActionLink to={`/tickets?projectId=${milestone.projectId}`}>
          프로젝트 보드에서 보기
        </PanelActionLink>
      }
      bodyClassName="p-0"
    >
      {renderContent()}
    </PixelPanel>
  );
};
