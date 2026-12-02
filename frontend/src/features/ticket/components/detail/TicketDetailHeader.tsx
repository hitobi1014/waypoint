import { Link, useNavigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { Button } from '@/components/ui/button';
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

  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="경로"
          className="text-muted-foreground flex items-center gap-2"
        >
          <Link
            to="/tickets"
            className="hover:text-foreground flex items-center gap-1"
          >
            <PixelIcon name="chevron-left" />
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
            <PixelIcon name="edit" />
            수정
          </Button>
          <Button
            variant="outline"
            className="text-destructive"
            onClick={onDelete}
          >
            <PixelIcon name="trash" />
            삭제
          </Button>
        </div>
      </div>

      <h1 className="text-xl leading-tight break-words">{ticket.title}</h1>

      <div>
        <PixelBadge status={ticket.status} className="h-8 px-3" />
      </div>
    </header>
  );
};
