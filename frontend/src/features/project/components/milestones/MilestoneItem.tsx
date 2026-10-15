import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import { formatDisplayDate, isPastDate } from '@/utils/dateUtils.ts';
import { CircleAlert } from 'lucide-react';

interface MilestoneItemProps {
  milestone: MilestoneDetail;
}

export const MilestoneItem = ({ milestone }: MilestoneItemProps) => {
  const milestoneStatusConfig = MILESTONE_STATUS_CONFIG[milestone.status];

  const startDate = formatDisplayDate(milestone.startDate);
  const dueDate = formatDisplayDate(milestone.dueDate);
  const dueDateIsPast = isPastDate(milestone.dueDate);

  // 진행률 계산
  const progress =
    milestone.totalTickets > 0
      ? (milestone.doneTickets / milestone.totalTickets) * 100
      : 0;

  const displayDate = () => {
    if (dueDateIsPast)
      return (
        <div className="flex items-center gap-x-2">
          <CircleAlert className="size-3" />
          <p className="font-semibold text-red-700">
            {startDate} ~ {dueDate} • 마감 지남
          </p>
        </div>
      );
    else
      return (
        <p className="text-muted-foreground">
          {startDate} ~ {dueDate}
        </p>
      );
  };

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-1 p-2',
        dueDateIsPast && 'rounded-md border border-red-200 bg-red-100',
      )}
    >
      {/*title, status*/}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-x-2">
          <div
            className={cn(
              'h-2 w-2 rounded-full',
              milestoneStatusConfig.badgeColor,
            )}
          />
          <p>{milestone.title}</p>
        </div>

        <p
          className={cn(
            'text-xs font-semibold',
            milestoneStatusConfig.textColor,
          )}
        >
          {MILESTONE_STATUS_CONFIG[milestone.status].label}
        </p>
      </div>

      {/*date*/}
      <div className="text-xs">{displayDate()}</div>

      {/*progress bar + tickets*/}
      <div className="flex items-center gap-x-2">
        {/* 프로그레스 바 */}
        <div className="flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className={cn(
              'h-2 transition-all',
              dueDateIsPast ? 'bg-red-500' : 'bg-blue-500',
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        {/* 티켓 개수 */}
        <p className="text-muted-foreground text-xs">
          {milestone.doneTickets}/{milestone.totalTickets}
        </p>
      </div>
    </div>
  );
};
