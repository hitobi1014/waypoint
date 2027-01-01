import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type {
  KanbanColumn,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { KanbanColumn as KanbanColumnComponent } from '@/features/ticket/components/KanbanColumn.tsx';
import { useEffect, useMemo, useState } from 'react';
import { useProjects } from '@/features/project/api/useProjects.ts';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
} from '@/features/ticket/constants/ticketStatus.ts';
import { placeSubtasksUnderParent } from '@/features/ticket/utils/subtaskTickets.ts';
import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { useStatusUpdateTicket } from '@/features/ticket/api/useTickets.ts';
import { toast } from '@/components/ui/toast.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { useExpGain } from '@/features/player/hooks/useExpGain.ts';
import { TICKET_STATUS_UPDATE_FAILURE_MESSAGE } from '@/features/ticket/constants/apiMessage.ts';

interface KanbanBoardProps {
  tickets: TicketListResponse[];
  onTicketClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
}

export const KanbanBoard = ({
  tickets,
  onTicketClick,
  onDelete,
}: KanbanBoardProps) => {
  const projectId = useProjectIdParam();
  const { data: projects = [] } = useProjects();
  const updateStatus = useStatusUpdateTicket(projectId);
  const { data: stats } = usePlayerStats();
  const effectsEnabled = stats?.effectsEnabled ?? true;
  const { gain, track } = useExpGain();
  // 방금 드롭한 티켓: 짧은 이펙트를 보여주기 위한 UI 전용 상태 (데이터 로직과 무관)
  const [droppedTicketId, setDroppedTicketId] = useState<number | null>(null);

  useEffect(() => {
    if (droppedTicketId == null) return;
    const timer = setTimeout(() => setDroppedTicketId(null), 900);
    return () => clearTimeout(timer);
  }, [droppedTicketId]);

  // projectId -> 프로젝트명 (카드에 프로젝트명 표시용)
  const projectNames = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  // 티켓을 상태별로 그룹화
  const columns: KanbanColumn[] = useMemo(() => {
    return TICKET_STATUS_VALUES.map((status) => ({
      status,
      label: TICKET_STATUS_CONFIG[status].label,
      tickets: placeSubtasksUnderParent(
        tickets.filter((ticket) => ticket.status === status),
      ),
    }));
  }, [tickets]);

  const handleDragEnd = (event: DragEndEvent) => {
    if (event.canceled) return;

    const { source, target } = event.operation;
    if (source == null || target == null) return;

    // target.id는 string | number라서 실제 status 값인지 검사해서 좁힌다
    const newStatus = TICKET_STATUS_VALUES.find(
      (status) => status === target.id,
    );
    if (newStatus == null) return;

    const ticket = tickets.find((t) => t.id === Number(source.id));
    if (ticket != null) changeStatus(ticket, newStatus);
  };

  // 드래그 드롭과 카드 메뉴(모바일 대안)가 함께 쓴다
  const changeStatus = (
    ticket: TicketListResponse,
    newStatus: TicketStatus,
  ) => {
    // 같은 컬럼이면 변경 없음
    if (ticket.status === newStatus) return;

    const ticketId = ticket.id;
    if (effectsEnabled) setDroppedTicketId(ticketId);
    const showGain =
      effectsEnabled && newStatus === 'DONE' ? track(ticketId) : undefined;

    // 낙관적 업데이트로 이미 화면이 바뀌므로 실패했을 때만 알린다
    updateStatus.mutate(
      { ticketId, status: newStatus },
      {
        onSuccess: () => {
          void showGain?.();
          // 끝난 서브태스크는 목록에서 바로 사라지므로 왜 없어졌는지 알린다
          if (newStatus === 'DONE' && ticket.parentTicketId != null)
            toast.add({
              type: 'success',
              title: '서브태스크를 완료했습니다',
              description: '완료한 서브태스크는 목록에서 숨깁니다.',
            });
        },
        onError: (error) =>
          toast.add({
            type: 'error',
            priority: 'high',
            title: '상태 변경 실패',
            description: error.message || TICKET_STATUS_UPDATE_FAILURE_MESSAGE,
          }),
      },
    );
  };

  return (
    <div className="scrollbar-subtle flex min-h-0 flex-1 snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain p-2 pb-3 md:snap-none">
      <DragDropProvider onDragEnd={handleDragEnd}>
        {columns.map((column) => (
          <KanbanColumnComponent
            key={column.status}
            column={column}
            projectNames={projectNames}
            droppedTicketId={droppedTicketId}
            expGain={gain}
            onTicketClick={onTicketClick}
            onDelete={onDelete}
            onStatusChange={changeStatus}
          />
        ))}
      </DragDropProvider>
    </div>
  );
};
