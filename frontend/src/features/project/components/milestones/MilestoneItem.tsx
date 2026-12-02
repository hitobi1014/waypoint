import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import {
  formatDateRange,
  formatDisplayDate,
  isPastDate,
} from '@/utils/dateUtils.ts';
import { CircleAlert } from 'lucide-react';

interface MilestoneItemProps {
  milestone: MilestoneDetail;
}

export const MilestoneItem = ({ milestone }: MilestoneItemProps) => {
  const milestoneStatusConfig = MILESTONE_STATUS_CONFIG[milestone.status];

  const dateRange = formatDateRange(milestone.startDate, milestone.dueDate);
  // 완료(DONE)된 마일스톤은 마감일이 지나도 지연으로 보지 않는다
  const dueDateIsPast =
    milestone.status !== 'DONE' && isPastDate(milestone.dueDate);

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
          <p className="text-tone-danger-ink font-semibold">
            {/* 마감일만 있으면 범위 문구에 '마감'이 들어가 중복되므로 날짜만 보여준다 */}
            {milestone.startDate
              ? dateRange
              : formatDisplayDate(milestone.dueDate)}{' '}
            • 마감 지남
          </p>
        </div>
      );
    else return <p className="text-muted-foreground">{dateRange}</p>;
  };

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-1 p-2',
        dueDateIsPast && 'border-l-tone-danger-solid border-l-2 pl-3',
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
        <div className="bg-muted flex-1 overflow-hidden rounded-full">
          <div
            className={cn(
              'h-2 transition-all',
              milestone.status === 'DONE'
                ? 'bg-tone-olive-solid'
                : 'bg-tone-navy-solid',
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
