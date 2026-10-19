import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { TicketFilters } from '@/features/ticket/components/TicketFilters.tsx';
import { KanbanBoard } from '@/features/ticket/components/KanbanBoard.tsx';
import { KanbanBoardSkeleton } from '@/features/ticket/components/KanbanBoardSkeleton.tsx';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';

const TicketList = () => {
  const projectId = useProjectIdParam();

  const { data: tickets = [], isLoading, isError } = useTickets(projectId);

  if (isLoading) {
    return (
      <div className="p-8">
        <header className="mb-6">
          <h1 className="text-3xl font-bold">티켓 관리</h1>
          <TicketFilters />
        </header>
        <KanbanBoardSkeleton />
      </div>
    );
  }

  if (isError) {
    return <div className="p-8">티켓을 불러올 수 없습니다.</div>;
  }

  return (
    <div className="p-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">티켓 관리</h1>
        <TicketFilters />
      </header>
      <KanbanBoard tickets={tickets} />
    </div>
  );
};

export default TicketList;
