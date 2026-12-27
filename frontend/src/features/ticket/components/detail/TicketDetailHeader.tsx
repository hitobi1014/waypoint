import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { TicketStatusSelect } from '@/features/ticket/components/detail/TicketStatusSelect.tsx';
import {
  DeleteIconButton,
  EditLinkButton,
} from '@/components/DetailActionButtons.tsx';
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
          <EditLinkButton to={`/tickets/${ticket.id}/edit`} />
          <DeleteIconButton aria-label="티켓 삭제" onClick={onDelete} />
        </div>
      </div>

      <h1 className="text-xl leading-tight break-words">{ticket.title}</h1>

      <div>
        <TicketStatusSelect
          key={ticket.id}
          ticketId={ticket.id}
          status={ticket.status}
        />
      </div>
    </header>
  );
};
