import type {
  KanbanColumn as KanbanCol,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';
import { TicketCard } from '@/features/ticket/components/TicketCard.tsx';
import { useDroppable } from '@dnd-kit/react';

interface KanbanColumnProps {
  column: KanbanCol;
  projectNames: Map<number, string>;
  onTicketClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
}
export const KanbanColumn = ({
  column,
  projectNames,
  onTicketClick,
  onDelete,
}: KanbanColumnProps) => {
  const statusConfig = TICKET_STATUS_CONFIG[column.status];
  const { ref, isDropTarget } = useDroppable({
    id: column.status,
  });

  return (
    <div className="flex min-h-0 w-72 shrink-0 flex-col gap-3">
      {/* 컬럼 헤더 */}
      <div className="flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={cn('h-3 w-3 rounded-full', statusConfig.dotClassName)}
          />
          <h3 className="font-semibold">{column.label}</h3>
          <span className="text-muted-foreground text-sm">
            {column.tickets.length}
          </span>
        </div>
      </div>

      {/* 티켓 카드 목록 */}
      <div
        ref={ref}
        className={cn(
          'scrollbar-subtle flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto border border-transparent',
          isDropTarget && 'border-primary bg-accent border-dashed',
        )}
      >
        {column.tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-muted-foreground">아직 티켓이 없습니다</p>
          </div>
        ) : (
          column.tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              projectName={projectNames.get(ticket.projectId)}
              onClick={onTicketClick}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
};
