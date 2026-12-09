import type { MilestoneDetail } from '@/features/milestone/types.ts';
import { cn } from '@/lib/utils.ts';
import { MILESTONE_STATUS_CONFIG } from '@/features/milestone/constants/milestoneStatus.ts';
import {
  formatDateRange,
  formatDisplayDate,
  isPastDate,
} from '@/utils/dateUtils.ts';
import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';

interface MilestoneItemProps {
  projectId: number;
  milestone: MilestoneDetail;
}

export const MilestoneItem = ({ projectId, milestone }: MilestoneItemProps) => {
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
          <PixelIcon name="alert" className="size-4" />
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
    <Link
      to={`/projects/${projectId}/milestones/${milestone.id}`}
      className={cn(
        'hover:bg-accent grid grid-cols-1 gap-1 p-2',
        dueDateIsPast && 'border-l-tone-danger-solid border-l-2 pl-3',
      )}
    >
      {/*title, status*/}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-x-2">
          <div className={cn('h-2 w-2', milestoneStatusConfig.badgeColor)} />
          <p>{milestone.title}</p>
        </div>

        <p className={cn('font-semibold', milestoneStatusConfig.textColor)}>
          {MILESTONE_STATUS_CONFIG[milestone.status].label}
        </p>
      </div>

      {/*date*/}
      <div>{displayDate()}</div>

      {/*progress bar + tickets*/}
      <div className="flex items-center gap-x-2">
        {/* 프로그레스 바 */}
        <PixelBar
          value={progress}
          label={`${milestone.title} 진행률`}
          segments={10}
          fillClassName={
            milestone.status === 'DONE'
              ? 'bg-tone-olive-solid'
              : 'bg-tone-navy-solid'
          }
        />
        {/* 티켓 개수 */}
        <p className="text-muted-foreground">
          {milestone.doneTickets}/{milestone.totalTickets}
        </p>
      </div>
    </Link>
  );
};
