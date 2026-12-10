import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useWeeklyRecords } from '@/features/quest/api/useQuests.ts';
import { getWeekRange } from '@/features/quest/utils/weekLabel.ts';

const WEEKS = 4;

/** 최근 4주의 모험 기록. 서버가 최신 주부터 준다 */
export const WeeklyRecords = ({ judgedAt }: { judgedAt: number }) => {
  const { data, isError } = useWeeklyRecords(WEEKS, judgedAt);

  const renderBody = () => {
    if (isError) return <p>주간 기록을 불러오지 못했습니다.</p>;
    if (!data) return <Skeleton className="h-40" />;

    return (
      <ul className="divide-px-line divide-y-2 divide-dashed">
        {data.map((week, index) => (
          <li
            key={week.weekStart}
            className="flex flex-col gap-1 py-2 md:flex-row md:items-center md:justify-between md:gap-4"
          >
            <span className={index === 0 ? 'text-primary' : undefined}>
              {getWeekRange(week.weekStart, week.weekEnd)}
              {index === 0 && ' (이번 주)'}
            </span>
            <span className="text-muted-foreground flex flex-wrap gap-x-4">
              <span>티켓 {week.completedTicketCount}</span>
              <span>활동 {week.activeDays}일</span>
              <span>퀘스트 {week.completedQuestCount}</span>
              <span className="text-foreground">EXP {week.earnedExp}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return <PixelPanel title="주간 모험 기록">{renderBody()}</PixelPanel>;
};
