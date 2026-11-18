import type { TicketListResponse } from '@/features/ticket/types.ts';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { CalendarDays, Folder } from 'lucide-react';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { TicketActionsMenu } from '@/features/ticket/components/TicketActionsMenu.tsx';
import { formatDisplayDate } from '@/utils/dateUtils.ts';
import { useDraggable } from '@dnd-kit/react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip.tsx';
import { SubtaskProgress } from '@/features/ticket/components/SubtaskProgress.tsx';
import { useOverflowCount } from '@/features/ticket/hooks/useOverflowCount.ts';
import { LabelDotBadge } from '@/features/label/components/LabelDotBadge.tsx';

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
  const { ref: dragRef, isDragging } = useDraggable({
    id: ticket.id,
  });
  const { ref, hiddenCount } = useOverflowCount<HTMLDivElement>(ticket.labels);

  return (
    <Card
      ref={dragRef}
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
            <Folder className="h-4 w-4" /> {projectName}
          </p>
        )}
        <div className="flex justify-between gap-2">
          <CustomBadge
            label={priorityConfig.label}
            className={cn('shrink-0', priorityConfig.badgeClassName)}
          />

          <div className="flex items-center gap-2">
            <SubtaskProgress
              total={ticket.subtaskCount}
              done={ticket.doneSubtaskCount}
            />
            {/* 마감일 */}
            {ticket.dueDate && (
              <div className="flex items-center gap-1 text-xs">
                <CalendarDays className="h-3 w-3" />
                {formatDisplayDate(ticket.dueDate)}
              </div>
            )}
          </div>
        </div>
        {ticket.labels.length > 0 && (
          <div className="flex items-start gap-1">
            {/* 한 줄 높이로 고정: 넘친 라벨은 둘째 줄로 밀려 가려진다 */}
            <div
              ref={ref}
              className="flex h-5 min-w-0 flex-1 flex-wrap gap-1 overflow-hidden"
            >
              {ticket.labels.map((label) => (
                <LabelDotBadge
                  key={label.id}
                  name={label.name}
                  color={label.color}
                />
              ))}
            </div>
            {hiddenCount > 0 && (
              <Tooltip>
                <TooltipTrigger
                  delay={0}
                  render={
                    <span className="bg-muted text-muted-foreground shrink-0 cursor-default rounded-full px-2 text-xs leading-5" />
                  }
                >
                  +{hiddenCount}
                </TooltipTrigger>
                <TooltipContent className="bg-background flex-wrap">
                  {/* 줄바꿈으로 밀린 라벨은 항상 배열 뒤쪽이다 */}
                  {ticket.labels.slice(-hiddenCount).map((label) => (
                    <LabelDotBadge
                      key={label.id}
                      name={label.name}
                      color={label.color}
                    />
                  ))}
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
