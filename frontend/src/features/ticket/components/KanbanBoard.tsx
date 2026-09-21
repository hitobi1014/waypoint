import type { Ticket, KanbanColumn } from '@/features/ticket/types.ts';
import { KanbanColumn as KanbanColumnComponent } from '@/features/ticket/components/KanbanColumn.tsx';
import { useMemo } from 'react';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_VALUES,
} from '@/features/ticket/constants/ticketStatus.ts';

interface KanbanBoardProps {
  tickets: Ticket[];
}

export function KanbanBoard({ tickets }: KanbanBoardProps) {
  // 티켓을 상태별로 그룹화
  const columns: KanbanColumn[] = useMemo(() => {
    return TICKET_STATUS_VALUES.map((status) => ({
      status,
      label: TICKET_STATUS_CONFIG[status].label,
      tickets: tickets.filter((ticket) => ticket.status === status),
    }));
  }, [tickets]);

  return (
    // <div className="grid grid-cols-5 gap-4">
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {columns.map((column) => (
        <KanbanColumnComponent key={column.status} column={column} />
      ))}
    </div>
  );
}
