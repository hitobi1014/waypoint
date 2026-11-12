import type { TicketListResponse } from '@/features/ticket/types.ts';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { CalendarDays, FolderCode } from 'lucide-react';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { TicketActionsMenu } from '@/features/ticket/components/TicketActionsMenu.tsx';
import { formatDisplayDate } from '@/utils/dateUtils.ts';
import { useDraggable } from '@dnd-kit/react';

interface TicketCardProps {
  ticket: TicketListResponse;
  projectName?: string;
  onClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
}

export const TicketCard = ({
  ticket,
  projectName,
  onClick,
  onDelete,
}: TicketCardProps) => {
  const projectId = useProjectIdParam();
  const priorityConfig = TICKET_PRIORITY_CONFIG[ticket.priority];
  const { ref, isDragging } = useDraggable({
    id: ticket.id,
  });

  return (
    <Card
      ref={ref}
      tabIndex={0}
      onClick={() => onClick(ticket)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(ticket);
        }
      }}
      className={cn(
        'cursor-pointer transition-shadow hover:shadow-md',
        isDragging && 'opacity-50',
      )}
    >
      <CardHeader className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-medium">{ticket.title}</h4>
          <TicketActionsMenu onDelete={() => onDelete(ticket)} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 p-3 pt-0">
        {/* 프로젝트 필터가 전체일 때만 프로젝트명 표시 */}
        {projectId === undefined && projectName && (
          <p className="text-muted-foreground flex items-center gap-x-1 text-xs">
            <FolderCode className="h-4 w-4" /> {projectName}
          </p>
        )}
        <div className="flex justify-between gap-2">
          <CustomBadge
            label={priorityConfig.label}
            className={cn('shrink-0', priorityConfig.badgeClassName)}
          />

          {/* 마감일 */}
          {ticket.dueDate && (
            <div className="flex items-center gap-1 text-xs">
              <CalendarDays className="h-3 w-3" />
              {formatDisplayDate(ticket.dueDate)}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
