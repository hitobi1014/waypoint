import { differenceInCalendarDays, parseISO } from 'date-fns';
import { MarkdownView } from '@/components/markdown/MarkdownView.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import type { KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { MilestoneStatusBadge } from '@/features/milestone/components/MilestoneStatusBadge.tsx';
import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  isPastDate,
} from '@/utils/dateUtils.ts';
import { useNavigate } from 'react-router-dom';

interface MilestoneCardProps {
  milestone: Milestone;
  onEdit?: (milestone: Milestone) => void;
  onDelete?: (milestone: Milestone) => void;
  onStatusChange?: (milestone: Milestone, status: MilestoneStatus) => void;
}

const formatPeriod = (startDate: string | null, dueDate: string | null) => {
  if (!startDate && !dueDate) return '기간 미정';
  const start = startDate ? formatDisplayDate(startDate) : '';
  const due = dueDate ? formatDisplayDate(dueDate) : '';
  return `${start} ~ ${due}`.trim();
};

export const MilestoneCard = ({
  milestone,
  onEdit,
  onDelete,
  onStatusChange,
}: MilestoneCardProps) => {
  const { ticketCount, completedTicketCount } = milestone;
  const navigate = useNavigate();

  // 완료(DONE)된 마일스톤은 마감일이 지나도 지연으로 보지 않는다
  const isOverdue =
    milestone.status !== 'DONE' && isPastDate(milestone.dueDate);
  const isInProgress = milestone.status === 'IN_PROGRESS';
  const overdueDays = milestone.dueDate
    ? differenceInCalendarDays(new Date(), parseISO(milestone.dueDate))
    : 0;
  const progress =
    ticketCount > 0 ? (completedTicketCount / ticketCount) * 100 : 0;

  // 카드 자체가 포커스된 경우에만 키보드로 열기 (내부 버튼의 키 입력은 무시)
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onEdit?.(milestone);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() =>
        navigate(`/projects/${milestone.projectId}/milestones/${milestone.id}`)
      }
      onKeyDown={handleKeyDown}
      className={cn(
        'bg-card pixel-border p-4 hover:[--pxb-color:var(--px-mint)]',
        // 지연: 위험색 테두리 / 진행 중: 파랑 테두리
        isOverdue && '[--pxb-color:var(--tone-danger-solid)]',
        !isOverdue && isInProgress && '[--pxb-color:var(--tone-navy-solid)]',
      )}
    >
      {/*status, menu*/}
      <div className="flex items-center justify-between">
        <MilestoneStatusBadge
          status={milestone.status}
          onChange={(status) => onStatusChange?.(milestone, status)}
        />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="마일스톤 메뉴"
                onClick={(e) => e.stopPropagation()}
              />
            }
          >
            <PixelIcon name="more" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onClick={() => onEdit?.(milestone)}>
              수정
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete?.(milestone)}
            >
              삭제
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/*title, description*/}
      <h3 className="mt-1 font-semibold">{milestone.title}</h3>
      {milestone.description && (
        <MarkdownView className="mt-2">{milestone.description}</MarkdownView>
      )}

      {/*period, progress, updatedAt*/}
      <div className="border-px-line mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-dashed pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div
            className={cn(
              'flex items-center gap-x-2',
              isOverdue
                ? 'text-tone-danger-ink font-semibold'
                : 'text-muted-foreground',
            )}
          >
            <PixelIcon name="calendar" className="size-4" />
            <span>{formatPeriod(milestone.startDate, milestone.dueDate)}</span>
            {isOverdue && (
              <span className="bg-tone-danger flex items-center gap-x-1 px-1.5">
                <PixelIcon name="alert" className="size-4" />
                {overdueDays}일 지남
              </span>
            )}
          </div>
          {ticketCount > 0 ? (
            <div className="flex items-center gap-x-2">
              <PixelBar
                value={progress}
                label={`${milestone.title} 진행률`}
                segments={10}
                fillClassName="bg-tone-navy-solid"
                className="w-28"
              />
              <span className="text-muted-foreground">
                {completedTicketCount}/{ticketCount}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground">티켓 없음</span>
          )}
        </div>
        <span className="text-muted-foreground">
          수정 {formatDisplayDateTime(milestone.updatedAt, '-')}
        </span>
      </div>
    </div>
  );
};
