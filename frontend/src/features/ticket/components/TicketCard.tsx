import type { TicketListResponse } from '@/features/ticket/types.ts';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { cn } from '@/lib/utils.ts';
import { CalendarDays, Ellipsis } from 'lucide-react';
import { format } from 'date-fns';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { Button } from '@/components/ui/button.tsx';

interface TicketCardProps {
  ticket: TicketListResponse;
  projectName?: string;
  onClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
}

interface TicketDropdownProps {
  onDeleteClick: () => void;
}

const TicketDropdown = ({ onDeleteClick }: TicketDropdownProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="티켓 메뉴"
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem variant="destructive" onClick={onDeleteClick}>
          삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const TicketCard = ({
  ticket,
  projectName,
  onClick,
  onDelete,
}: TicketCardProps) => {
  const projectId = useProjectIdParam();
  const priorityConfig = TICKET_PRIORITY_CONFIG[ticket.priority];

  return (
    <Card
      tabIndex={0}
      onClick={() => onClick(ticket)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(ticket);
        }
      }}
      className="cursor-pointer transition-shadow hover:shadow-md"
    >
      <CardHeader className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-medium">{ticket.title}</h4>
          <TicketDropdown onDeleteClick={() => onDelete(ticket)} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 p-3 pt-0">
        {/* 프로젝트 필터가 전체일 때만 프로젝트명 표시 */}
        {projectId === undefined && projectName && (
          <p className="text-muted-foreground text-xs">📁 {projectName}</p>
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
              {format(new Date(ticket.dueDate), 'yyyy/MM/dd')}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
