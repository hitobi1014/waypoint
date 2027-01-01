import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTickets } from '@/features/ticket/api/useTickets.ts';
import { KanbanBoard } from '@/features/ticket/components/KanbanBoard.tsx';
import { KanbanBoardSkeleton } from '@/features/ticket/components/KanbanBoardSkeleton.tsx';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { DeleteTicketDialog } from '@/features/ticket/components/modal/DeleteTicketDialog.tsx';
import type { TicketListResponse } from '@/features/ticket/types.ts';
import {
  useTicketFilterStore,
  useTicketUIStore,
} from '@/features/ticket/store.ts';
import { TicketCardList } from '@/features/ticket/components/table/TicketCardList.tsx';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';
import { TicketTable } from '@/features/ticket/components/table/TicketTable.tsx';
import { TicketFilterBar } from '@/features/ticket/components/filter/TicketFilterBar.tsx';
import { TicketSearchInput } from '@/features/ticket/components/filter/TicketSearchInput.tsx';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { TicketFilters } from '@/features/ticket/components/TicketFilters.tsx';
import { filterTickets } from '@/features/ticket/utils/filterTickets.ts';
import {
  getVisibleTickets,
  placeSubtasksUnderParent,
} from '@/features/ticket/utils/subtaskTickets.ts';
import { searchTickets } from '@/features/ticket/utils/searchTickets.ts';

const TicketList = () => {
  const navigate = useNavigate();
  const projectId = useProjectIdParam();
  const {
    data: tickets = [],
    isLoading,
    isError,
    refetch,
  } = useTickets(projectId);
  const { viewMode, showSubtasks } = useTicketUIStore();
  const isMobile = useIsMobile();
  const { filters, setFilters } = useTicketFilterStore();

  const isSearching = filters.search.trim() !== '';
  // 검색은 스위치가 꺼져 있어도 서브태스크까지 찾는다
  const searchedTickets = searchTickets(
    getVisibleTickets(tickets, showSubtasks || isSearching),
    filters.search,
  );
  const filterTicketList = filterTickets(
    searchedTickets,
    filters.status,
    filters.priority,
    filters.label,
  );

  const [deleteTarget, setDeleteTarget] = useState<TicketListResponse | null>(
    null,
  );

  // 생성/상세는 별도 페이지. 프로젝트 필터는 생성 페이지의 기본값으로 넘긴다.
  const openCreate = () =>
    navigate(
      projectId ? `/tickets/new?projectId=${projectId}` : '/tickets/new',
    );

  const openDetail = (ticketId: number) => navigate(`/tickets/${ticketId}`);

  const renderContent = () => {
    if (isLoading && viewMode === 'board') return <KanbanBoardSkeleton />;
    if (isError)
      return (
        <PixelState
          state="error"
          title="티켓을 불러올 수 없습니다."
          action={
            <Button variant="outline" onClick={() => refetch()}>
              다시 시도
            </Button>
          }
        />
      );

    // 빈 칸반 열이나 빈 표 대신, 검색 때문에 비었다는 것을 알린다
    if (!isLoading && isSearching && filterTicketList.length === 0)
      return <PixelState state="empty" title="검색 결과가 없습니다." />;

    if (viewMode === 'board') {
      return (
        <KanbanBoard
          tickets={filterTicketList}
          onTicketClick={(ticket) => openDetail(ticket.id)}
          onDelete={setDeleteTarget}
        />
      );
    }

    // 구조 자체가 다르므로 여기만 JS 분기: 모바일은 카드, 데스크톱은 표
    if (isMobile)
      return (
        <TicketCardList
          isLoading={isLoading}
          tickets={placeSubtasksUnderParent(filterTicketList)}
          onTicketClick={(ticket) => openDetail(ticket.id)}
          onDelete={setDeleteTarget}
        />
      );

    return (
      <TicketTable
        isLoading={isLoading}
        tickets={placeSubtasksUnderParent(filterTicketList)}
        onTicketClick={(ticket) => openDetail(ticket.id)}
        onDelete={setDeleteTarget}
      />
    );
  };

  return (
    <div className="flex h-full flex-col p-4 md:p-8">
      <header className="mb-6">
        <h1 className="text-xl">티켓 관리</h1>
        <TicketFilters onCreate={openCreate} />
        <Separator className="my-2" />
        <div className="flex items-center gap-3">
          <TicketSearchInput
            value={filters.search}
            onChange={(search) => setFilters({ ...filters, search })}
          />
          <TicketFilterBar
            tickets={searchedTickets}
            value={filters}
            onChange={setFilters}
          />
        </div>
      </header>
      {/* 칸반/리스트 모두 헤더를 제외한 남은 높이 안에서 스크롤 */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {renderContent()}
      </div>
      {deleteTarget && (
        <DeleteTicketDialog
          onClose={() => {
            setDeleteTarget(null);
          }}
          ticketId={deleteTarget.id}
          ticketTitle={deleteTarget.title}
          subtaskCount={deleteTarget.subtaskCount}
        />
      )}
    </div>
  );
};

export default TicketList;
