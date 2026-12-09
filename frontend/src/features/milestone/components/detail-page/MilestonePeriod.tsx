import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import {
  formatDDayShort,
  formatDisplayDate,
  getDaysUntil,
} from '@/utils/dateUtils.ts';

interface MilestonePeriodProps {
  startDate: string | null;
  dueDate: string | null;
  // 완료된 마일스톤은 남은 기간 대신 '완료'를 보여준다
  isDone?: boolean;
}

export const MilestonePeriod = ({
  startDate,
  dueDate,
  isDone = false,
}: MilestonePeriodProps) => {
  const leftDay = dueDate ? getDaysUntil(dueDate) : null;
  return (
    <PixelPanel title="기간">
      <div className="flex justify-between">
        <p>시작일</p>
        <p>{formatDisplayDate(startDate)}</p>
      </div>
      <div className="flex justify-between">
        <p>종료일</p>
        <p>{formatDisplayDate(dueDate)}</p>
      </div>
      <div className="border-px-line my-2 border-t-2 border-dashed" />
      <div className="flex justify-between">
        <p>남은 기간</p>
        <p className="text-primary">
          {isDone ? '완료' : formatDDayShort(leftDay)}
        </p>
      </div>
    </PixelPanel>
  );
};
