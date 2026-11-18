import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils.ts';
import CustomBadge from '@/components/CustomBadge.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import type { Ticket } from '@/features/ticket/types.ts';

interface TicketDetailHeaderProps {
  ticket: Ticket;
  projectName?: string;
  onDelete: () => void;
}

// 경로 + 수정/삭제 액션 + 제목 + 상태
export const TicketDetailHeader = ({
  ticket,
  projectName,
  onDelete,
}: TicketDetailHeaderProps) => {
  const navigate = useNavigate();
  const status = TICKET_STATUS_CONFIG[ticket.status];

  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="경로"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <Link
            to="/tickets"
            className="hover:text-foreground flex items-center gap-1"
          >
            <ChevronLeft className="size-4" />
            티켓 목록
          </Link>
          {projectName && (
            <>
              <span aria-hidden="true">/</span>
              <span>{projectName}</span>
            </>
          )}
          {ticket.parentTicketId != null && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/tickets/${ticket.parentTicketId}`}
                className="hover:text-foreground max-w-48 truncate"
                title={ticket.parentTicketTitle ?? undefined}
              >
                {ticket.parentTicketTitle ?? `#${ticket.parentTicketId}`}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">#{ticket.id}</span>
        </nav>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(`/tickets/${ticket.id}/edit`)}
          >
            <Pencil className="size-4" />
            수정
          </Button>
          <Button
            variant="outline"
            className="text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="size-4" />
            삭제
          </Button>
        </div>
      </div>

      <h1 className="text-2xl leading-tight font-semibold break-words">
        {ticket.title}
      </h1>

      <div>
        <CustomBadge
          label={status.label}
          className={cn(status.badgeClassName, 'h-7 px-3 text-sm')}
        />
      </div>
    </header>
  );
};
