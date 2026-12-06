import { endOfMonth, format, startOfMonth } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';

/** 3열 x 4행 */
const MONTHS = Array.from({ length: 12 }, (_, i) => i);

interface CalendarMonthGridProps {
  /** 월을 고를 연도 */
  year: number;
  /** 지금 달력이 보여주는 달 (이 달을 채워서 표시한다) */
  currentMonth: Date;
  /** 이 날짜가 속한 달보다 이른 달은 선택할 수 없다 */
  minDate?: Date;
  /** 이 날짜가 속한 달보다 늦은 달은 선택할 수 없다 */
  maxDate?: Date;
  /** month: 0(1월) ~ 11(12월) */
  onSelect: (month: number) => void;
  /** 위의 연도를 눌렀을 때: 연도 선택 화면으로 돌아간다 */
  onYearClick: () => void;
}

/** 월 선택 화면: 정해진 연도의 1월~12월 */
export function CalendarMonthGrid({
  year,
  currentMonth,
  minDate,
  maxDate,
  onSelect,
  onYearClick,
}: CalendarMonthGridProps) {
  const today = new Date();

  // 일이 아니라 달 단위로 판단한다 (12월 6일이 최소라면 12월은 고를 수 있다)
  const isDisabled = (month: number) => {
    const date = new Date(year, month, 1);
    return (
      (minDate !== undefined && endOfMonth(date) < minDate) ||
      (maxDate !== undefined && startOfMonth(date) > maxDate)
    );
  };
  const isSameMonth = (date: Date, month: number) =>
    date.getFullYear() === year && date.getMonth() === month;

  return (
    <div className="flex w-[calc(var(--cell-size)*7)] flex-col gap-2 [--cell-size:--spacing(7)]">
      <div className="flex h-(--cell-size) items-center justify-center">
        <Button
          variant="ghost"
          size="xs"
          aria-label={`${year}년, 연도 선택으로 돌아가기`}
          onClick={onYearClick}
        >
          {year}년
          <PixelIcon name="chevron-up" className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {MONTHS.map((month) => (
          <Button
            key={month}
            variant="ghost"
            size="sm"
            disabled={isDisabled(month)}
            aria-current={isSameMonth(currentMonth, month) ? 'true' : undefined}
            className={cn(
              // 이번 달: 달력의 오늘과 같은 민트 테두리
              isSameMonth(today, month) &&
                'text-primary [--pxb-color:var(--px-mint)]',
              // 지금 보고 있는 달
              isSameMonth(currentMonth, month) &&
                'bg-primary text-primary-foreground',
            )}
            onClick={() => onSelect(month)}
          >
            {format(new Date(year, month, 1), 'LLL', { locale: ko })}
          </Button>
        ))}
      </div>
    </div>
  );
}
