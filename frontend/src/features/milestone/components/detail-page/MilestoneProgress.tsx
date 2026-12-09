import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import type { Milestone } from '@/features/milestone/types.ts';
import { TicketStatusCountList } from '@/features/ticket/components/TicketStatusCountList.tsx';
import { countByStatus } from '@/features/ticket/utils/countByStatus.ts';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { getMilestoneTickets } from '@/features/milestone/utils/milestoneTickets.ts';

interface MilestoneProgressProps {
  milestone: Milestone;
}

export const MilestoneProgress = ({ milestone }: MilestoneProgressProps) => {
  const { data: tickets, isLoading, isError } = useTickets(milestone.projectId);
  const displayTickets = tickets && getMilestoneTickets(tickets, milestone.id);

  // 퍼센트와 개수는 서버 값을 바로 쓰고, 상태별 개수만 티켓 목록을 기다린다
  const { totalTickets, doneTickets } = milestone;
  const progress =
    totalTickets > 0 ? Math.round((doneTickets / totalTickets) * 100) : 0;

  const renderStatusCounts = () => {
    if (isLoading) {
      return <p className="text-muted-foreground">티켓 불러오는 중...</p>;
    }

    if (isError) {
      return <PixelState state="error" title="티켓을 불러오지 못했습니다." />;
    }

    return (
      <TicketStatusCountList
        statusCounts={countByStatus(displayTickets ?? [])}
      />
    );
  };

  return (
    <PixelPanel title="진행률">
      <div className="flex flex-col gap-y-2">
        <div className="flex items-center gap-x-4">
          <p className="text-xl">{progress}%</p>
          <p className="text-muted-foreground text-xs">
            {doneTickets} / {totalTickets} 완료
          </p>
        </div>
        <PixelBar value={progress} label={`${milestone.title} 진행률`} />
        {renderStatusCounts()}
      </div>
    </PixelPanel>
  );
};
