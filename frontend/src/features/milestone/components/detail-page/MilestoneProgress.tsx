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

    // 티켓이 없어도 0%와 빈 바를 보여준다 (빈 상태 안내는 연결된 티켓 패널이 맡는다)
    const statusCounts = countByStatus(displayTickets ?? []);
    const totalTickets = displayTickets?.length ?? 0;
    const doneTickets = statusCounts.DONE;
    const progress =
      totalTickets > 0 ? Math.round((doneTickets / totalTickets) * 100) : 0;

    return (
      <div className="flex flex-col gap-y-2">
        <div className="flex items-center gap-x-4">
          <p className="text-xl">{Math.round(progress)}%</p>
          <p className="text-muted-foreground text-xs">
            {doneTickets} / {totalTickets} 완료
          </p>
        </div>
        <PixelBar value={progress} label={`${milestone.title} 진행률`} />
        <TicketStatusCountList statusCounts={statusCounts} />
      </div>
    );
  };

  return <PixelPanel title="진행률">{renderContent()}</PixelPanel>;
};
