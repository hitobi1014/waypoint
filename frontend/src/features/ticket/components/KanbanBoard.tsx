import type {
  KanbanColumn,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { KanbanColumn as KanbanColumnComponent } from '@/features/ticket/components/KanbanColumn.tsx';
import { useMemo } from 'react';
import { useProjects } from '@/features/project/api/useProjects.ts';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
} from '@/features/ticket/constants/ticketStatus.ts';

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
  const { data: projects = [] } = useProjects();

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
      tickets: tickets.filter((ticket) => ticket.status === status),
    }));
  }, [tickets]);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {columns.map((column) => (
        <KanbanColumnComponent
          key={column.status}
          column={column}
          projectNames={projectNames}
          onTicketClick={onTicketClick}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
