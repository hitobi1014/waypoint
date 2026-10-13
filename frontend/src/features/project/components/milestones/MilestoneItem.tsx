import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import { formatDisplayDate, isPastDate } from '@/utils/dateUtils.ts';
import { CircleAlert } from 'lucide-react';

interface MilestoneItemProps {
  milestone: MilestoneDetail;
}

export default function MilestoneItem({ milestone }: MilestoneItemProps) {
  // const statusConfig = TICKET_STATUS_CONFIG[column.status];
  const milestoneStatusConfig = MILESTONE_STATUS_CONFIG[milestone.status];

  const startDate = formatDisplayDate(milestone.startDate);
  const dueDate = formatDisplayDate(milestone.dueDate);
  const dueDateIsPast = isPastDate(dueDate);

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
      {/*date, tickets*/}
      <div className="flex items-center justify-between gap-x-2 text-xs">
        {displayDate()}
        <p className="text-muted-foreground">
          {milestone.doneTickets}/{milestone.totalTickets}
        </p>
      </div>
    </div>
  );
}
