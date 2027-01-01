import type { TicketListResponse } from '@/features/ticket/types.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import { cn } from '@/lib/utils.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { PlayerMascot } from '@/features/player/components/PlayerMascot.tsx';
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
import { ParentTicketName } from '@/features/ticket/components/ParentTicketName.tsx';
import { IdBadge } from '@/components/IdBadge.tsx';
import { useOverflowCount } from '@/features/ticket/hooks/useOverflowCount.ts';
import { LabelDotBadge } from '@/features/label/components/LabelDotBadge.tsx';

interface TicketCardProps {
  ticket: TicketListResponse;
  projectName?: string;
  /** 드롭 직후 이펙트: drop = 깜빡임, done = DONE 컬럼 완료 반짝임 */
  dropEffect?: 'drop' | 'done';
  /** 방금 얻은 EXP (잠깐 표시) */
  expGain?: number;
  onClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
  onStatusChange?: (ticket: TicketListResponse, status: TicketStatus) => void;
}

export const TicketCard = ({
  ticket,
  projectName,
  dropEffect,
  expGain,
  onClick,
  onDelete,
  onStatusChange,
}: TicketCardProps) => {
  const projectId = useProjectIdParam();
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
        'relative cursor-grab hover:[--pxb-color:var(--px-mint)]',
        // 드래그 중: 들어올려지며 민트 글로우
        isDragging && 'pixel-border-mint pixel-glow z-10 cursor-grabbing',
        // 드롭 직후: 깜빡임
        dropEffect && 'animate-px-flash pixel-border-mint pixel-glow',
      )}
    >
      {dropEffect === 'done' && (
        <PlayerMascot
          state="done"
          scale={2}
          decorative
          className="animate-px-pop pointer-events-none absolute -top-3 right-10"
        />
      )}
      {expGain != null && (
        <span
          role="status"
          className="animate-px-pop bg-primary text-primary-foreground pointer-events-none absolute -top-3 left-3 px-2"
        >
          +{expGain} EXP
        </span>
      )}
      <CardHeader className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-2">
            <IdBadge value={ticket.key} />
            <h4 className="line-clamp-2">{ticket.title}</h4>
            <ParentTicketName title={ticket.parentTicketTitle} />
          </div>
          <TicketActionsMenu
            currentStatus={ticket.status}
            onStatusChange={
              onStatusChange && ((status) => onStatusChange(ticket, status))
            }
            onDelete={() => onDelete(ticket)}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 p-3 pt-0">
        {/* 프로젝트 필터가 전체일 때만 프로젝트명 표시 */}
        {projectId === undefined && projectName && (
          <p className="text-muted-foreground flex items-center gap-x-1">
            <PixelIcon name="folder" className="size-4" /> {projectName}
          </p>
        )}
        <div className="flex justify-between gap-2">
          <PixelBadge priority={ticket.priority} className="shrink-0" />

          <div className="flex items-center gap-2">
            <SubtaskProgress
              total={ticket.subtaskCount}
              done={ticket.doneSubtaskCount}
            />
            {/* 마감일 */}
            {ticket.dueDate && (
              <div className="flex items-center gap-1">
                <PixelIcon name="calendar" className="size-4" />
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
              className="flex h-6 min-w-0 flex-1 flex-wrap gap-1 overflow-hidden"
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
                    <span className="bg-muted text-muted-foreground shrink-0 cursor-default px-2 leading-5" />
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
