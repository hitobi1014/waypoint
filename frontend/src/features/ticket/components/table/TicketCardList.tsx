import type { TicketListResponse } from '@/features/ticket/types.ts';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Skeleton } from '@/components/ui/skeleton';
import { LabelDotBadge } from '@/features/label/components/LabelDotBadge.tsx';
import { SubtaskProgress } from '@/features/ticket/components/SubtaskProgress.tsx';
import { ParentTicketName } from '@/features/ticket/components/ParentTicketName.tsx';
import { IdBadge } from '@/components/IdBadge.tsx';
import { TicketActionsMenu } from '@/features/ticket/components/TicketActionsMenu.tsx';
import { formatDisplayDate } from '@/utils/dateUtils.ts';

interface TicketCardListProps {
  tickets: TicketListResponse[];
  onTicketClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
  isLoading?: boolean;
}

// 모바일 리스트 뷰: 표 대신 카드로 쌓는다 (가로 스크롤 없음)
export const TicketCardList = ({
  tickets,
  onTicketClick,
  onDelete,
  isLoading = false,
}: TicketCardListProps) => {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (tickets.length === 0) {
    return <PixelState state="empty" title="표시할 티켓이 없어요" />;
  }

  return (
    <ul className="flex flex-col gap-3">
      {tickets.map((ticket) => (
        <li
          key={ticket.id}
          tabIndex={0}
          onClick={() => onTicketClick(ticket)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTicketClick(ticket);
            }
          }}
          className="bg-card pixel-border flex cursor-pointer flex-col gap-2 p-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-2">
              <IdBadge value={ticket.key} />
              <h4 className="line-clamp-2">{ticket.title}</h4>
              <ParentTicketName title={ticket.parentTicketTitle} />
            </div>
            <TicketActionsMenu onDelete={() => onDelete(ticket)} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PixelBadge status={ticket.status} />
            <PixelBadge priority={ticket.priority} />
            <SubtaskProgress
              total={ticket.subtaskCount}
              done={ticket.doneSubtaskCount}
            />
          </div>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
            {ticket.projectName && (
              <span className="flex min-w-0 items-center gap-1">
                <PixelIcon name="folder" className="size-4 shrink-0" />
                <span className="truncate">{ticket.projectName}</span>
              </span>
            )}
            {ticket.dueDate && (
              <span className="flex items-center gap-1">
                <PixelIcon name="calendar" className="size-4" />
                {formatDisplayDate(ticket.dueDate)}
              </span>
            )}
          </div>
          {ticket.labels.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {ticket.labels.map((label) => (
                <LabelDotBadge
                  key={label.id}
                  name={label.name}
                  color={label.color}
                />
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};
