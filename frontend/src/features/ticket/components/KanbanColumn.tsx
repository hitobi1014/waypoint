import type { KanbanColumn } from '@/features/ticket/types.ts';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';
import { TicketCard } from '@/features/ticket/components/TicketCard.tsx';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface KanbanColumnProps {
  column: KanbanColumn;
}
export function KanbanColumn({ column }: KanbanColumnProps) {
  const statusConfig = TICKET_STATUS_CONFIG[column.status];

  return (
    <div className="flex flex-col gap-3">
      {/* 컬럼 헤더 */}
      <div className="flex items-center justify-between">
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
      <div className="flex flex-col gap-2">
        {column.tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-muted-foreground mb-4">아직 티켓이 없습니다</p>
            <Button
              onClick={() => {
                /* 티켓 생성 모달 열기 */
              }}
            >
              <Plus className="h-4 w-4" />첫 티켓 만들기
            </Button>
          </div>
        ) : (
          column.tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))
        )}
      </div>
    </div>
  );
}
