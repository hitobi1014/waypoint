import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useActivity } from '@/features/player/api/playerQueries.ts';
import {
  buildActivityWeeks,
  getSeoulToday,
} from '@/features/player/utils/activityGrid.ts';
import { cn } from '@/lib/utils.ts';

const WEEKS = 26;

const getCellClass = (count: number) => {
  if (count === 0) return 'bg-px-line';
  if (count === 1) return 'bg-px-mint/35';
  if (count === 2) return 'bg-px-mint/60';
  if (count <= 4) return 'bg-px-mint';
  return 'bg-px-mint-hi';
};

/** 날짜별 완료 수 (티켓 + 서브태스크) */
export const ActivityHeatmap = () => {
  const { data, isPending } = useActivity(WEEKS);

  const renderGrid = () => {
    if (isPending) return <Skeleton className="h-30" />;
    if (!data) return <p>활동 기록을 불러오지 못했습니다.</p>;

    const total = data.reduce((sum, day) => sum + day.count, 0);

    return (
      <div
        role="img"
        aria-label={`최근 ${WEEKS}주: ${data.length}일 동안 ${total}건 완료`}
        className="flex gap-0.75 overflow-x-auto md:gap-1"
      >
        {buildActivityWeeks(data, WEEKS, getSeoulToday()).map((week) => (
          <div key={week[0].date} className="flex flex-col gap-0.75 md:gap-1">
            {week.map((cell) => (
              <span
                key={cell.date}
                title={`${cell.date} · ${cell.count}건`}
                className={cn(
                  'size-2.25 shrink-0 md:size-3.5',
                  getCellClass(cell.count),
                )}
              />
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <PixelPanel title={`활동 · 최근 ${WEEKS}주`}>{renderGrid()}</PixelPanel>
  );
};
