import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type {
  KanbanColumn as KanbanCol,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { cn } from '@/lib/utils.ts';
import { TicketCard } from '@/features/ticket/components/TicketCard.tsx';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import { useDroppable } from '@dnd-kit/react';
import type { ExpGain } from '@/features/player/hooks/useExpGain.ts';

interface KanbanColumnProps {
  column: KanbanCol;
  projectNames: Map<number, string>;
  /** 방금 드롭된 티켓 (드롭 이펙트용) */
  droppedTicketId: number | null;
  /** 방금 완료로 얻은 EXP */
  expGain: ExpGain | null;
  onTicketClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
  onStatusChange: (ticket: TicketListResponse, status: TicketStatus) => void;
}

// 컬럼 = RPG 창: 제목 바(상태 뱃지 + 개수) + 카드 목록
export const KanbanColumn = ({
  column,
  projectNames,
  droppedTicketId,
  expGain,
  onTicketClick,
  onDelete,
  onStatusChange,
}: KanbanColumnProps) => {
  const { ref, isDropTarget } = useDroppable({
    id: column.status,
  });

  return (
    <section
      aria-label={`${column.label} 컬럼`}
      className={cn(
        'bg-card pixel-border flex min-h-0 w-[85%] shrink-0 snap-start flex-col md:w-72',
        isDropTarget && 'pixel-border-mint pixel-glow',
      )}
    >
      <header className="bg-px-inset border-px-line flex shrink-0 items-center justify-between border-b-2 px-3 py-2">
        <PixelBadge status={column.status} />
        <span className="text-muted-foreground">{column.tickets.length}</span>
      </header>

      {/* 티켓 카드 목록 (드롭 영역) */}
      <div
        ref={ref}
        className={cn(
          'scrollbar-subtle flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3',
          isDropTarget && 'bg-accent',
        )}
      >
        {column.tickets.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 py-12">
            <Mascot state="empty" scale={2} decorative />
            <p>아직 티켓이 없습니다</p>
          </div>
        ) : (
          column.tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              projectName={projectNames.get(ticket.projectId)}
              dropEffect={
                ticket.id === droppedTicketId
                  ? column.status === 'DONE'
                    ? 'done'
                    : 'drop'
                  : undefined
              }
              expGain={
                ticket.id === expGain?.ticketId ? expGain.amount : undefined
              }
              onClick={onTicketClick}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </section>
  );
};
