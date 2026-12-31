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
      {/* 모바일: 경로가 길어도 버튼이 아랫줄로 밀리지 않고 오른쪽 위에 남는다 */}
      <div className="flex items-start justify-between gap-3 md:flex-wrap md:items-center">
        <nav
          aria-label="경로"
          className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-2 max-md:flex-1"
        >
          <Link
            to="/tickets"
            className="hover:text-foreground flex items-center gap-1 max-md:min-h-11 max-md:w-full"
          >
            <PixelIcon name="chevron-left" />
            티켓 목록
          </Link>
          {projectName && (
            <>
              {/* 모바일은 여기서 줄이 바뀌므로 구분 기호를 뺀다 */}
              <span aria-hidden="true" className="max-md:hidden">
                /
              </span>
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
        <div className="flex shrink-0 gap-2">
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
