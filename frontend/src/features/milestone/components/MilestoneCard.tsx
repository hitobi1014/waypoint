import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Calendar, CircleAlert, Ellipsis } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { Progress } from '@/components/ui/progress.tsx';
import { MilestoneStatusBadge } from '@/features/milestone/components/MilestoneStatusBadge.tsx';
import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  isPastDate,
} from '@/utils/dateUtils.ts';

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
      onClick={() => onEdit?.(milestone)}
      onKeyDown={handleKeyDown}
      className={cn(
        'bg-card cursor-pointer rounded-lg border p-4 transition-shadow hover:shadow-sm',
        isOverdue && 'border-l-4 border-red-200 border-l-red-500 bg-red-50',
        !isOverdue &&
          isInProgress &&
          'border-l-4 border-blue-200 border-l-blue-500 bg-blue-50',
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
                className="cursor-pointer"
                variant="ghost"
                size="icon-sm"
                aria-label="마일스톤 메뉴"
                onClick={(e) => e.stopPropagation()}
              />
            }
          >
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onEdit?.(milestone)}
            >
              수정
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer"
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
        <p className="text-muted-foreground mt-1 text-sm">
          {milestone.description}
        </p>
      )}

      {/*period, progress, updatedAt*/}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3 text-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div
            className={cn(
              'flex items-center gap-x-2',
              isOverdue
                ? 'font-semibold text-red-700'
                : 'text-muted-foreground',
            )}
          >
            <Calendar className="size-4" />
            <span>{formatPeriod(milestone.startDate, milestone.dueDate)}</span>
            {isOverdue && (
              <span className="flex items-center gap-x-1 rounded-sm bg-red-100 px-1.5 py-0.5 text-xs">
                <CircleAlert className="size-3" />
                {overdueDays}일 지남
              </span>
            )}
          </div>
          {ticketCount > 0 ? (
            <div className="flex items-center gap-x-2">
              <Progress
                value={progress}
                className="w-28"
                indicatorClassName={isOverdue ? 'bg-red-500' : 'bg-blue-500'}
                trackClassName={cn(
                  'h-1.5',
                  isOverdue ? 'bg-red-200' : 'bg-blue-200',
                )}
              />
              <span className="text-muted-foreground text-xs">
                {completedTicketCount}/{ticketCount}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground text-xs">티켓 없음</span>
          )}
        </div>
        <span className="text-muted-foreground text-xs">
          수정 {formatDisplayDateTime(milestone.updatedAt, '-')}
        </span>
      </div>
    </div>
  );
};
