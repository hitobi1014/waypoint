import { useState } from 'react';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { TicketFilters } from '@/features/ticket/components/TicketFilters.tsx';
import { KanbanBoard } from '@/features/ticket/components/KanbanBoard.tsx';
import { KanbanBoardSkeleton } from '@/features/ticket/components/KanbanBoardSkeleton.tsx';
import TicketPanel from '@/features/ticket/components/TicketPanel.tsx';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import type { FormMode } from '@/types/form.ts';
import { DeleteTicketDialog } from '@/features/ticket/components/modal/DeleteTicketDialog.tsx';
import type { TicketListResponse } from '@/features/ticket/types.ts';
import { useTicketUIStore } from '@/features/ticket/store.ts';
import { TicketTable } from '@/features/ticket/components/table/TicketTable.tsx';

const TicketList = () => {
  const projectId = useProjectIdParam();
  const { data: tickets = [], isLoading, isError } = useTickets(projectId);
  const { viewMode } = useTicketUIStore();

  const [deleteTarget, setDeleteTarget] = useState<TicketListResponse | null>(
    null,
  );

  // 패널은 페이지에 하나만 두고, 생성(헤더 버튼)/수정(카드 클릭) 모두 여기서 연다.
  // 닫힐 때 mode/ticketId를 지우지 않아야 닫힘 애니메이션 중 내용이 바뀌지 않는다.
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<FormMode>('create');
  const [selectedTicketId, setSelectedTicketId] = useState<number>();

  const openCreate = () => {
    setPanelMode('create');
    setSelectedTicketId(undefined);
    setPanelOpen(true);
  };

  const openEdit = (ticketId: number) => {
    setPanelMode('edit');
    setSelectedTicketId(ticketId);
    setPanelOpen(true);
  };

  const renderContent = () => {
    if (isLoading && viewMode === 'board') return <KanbanBoardSkeleton />;
    if (isError) return <div>티켓을 불러올 수 없습니다.</div>;

    if (viewMode === 'board') {
      return (
        <KanbanBoard
          tickets={tickets}
          onTicketClick={(ticket) => openEdit(ticket.id)}
          onDelete={setDeleteTarget}
        />
      );
    }

    return (
      <TicketTable
        isLoading={isLoading}
        tickets={tickets}
        onTicketClick={(ticket) => openEdit(ticket.id)}
        onDelete={setDeleteTarget}
      />
    );
  };

  return (
    <div className="flex h-full flex-col p-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">티켓 관리</h1>
        <TicketFilters onCreate={openCreate} />
      </header>
      {/* 칸반/리스트 모두 헤더를 제외한 남은 높이 안에서 스크롤 */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {renderContent()}
      </div>
      <TicketPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        mode={panelMode}
        ticketId={selectedTicketId}
        projectId={projectId}
      />
      {deleteTarget && (
        <DeleteTicketDialog
          onClose={() => {
            setDeleteTarget(null);
          }}
          ticketId={deleteTarget.id}
          ticketTitle={deleteTarget.title}
        />
      )}
    </div>
  );
};

export default TicketList;
