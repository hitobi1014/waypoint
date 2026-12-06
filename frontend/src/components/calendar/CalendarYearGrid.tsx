import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';

/** 3열 x 4행 */
const YEARS_PER_PAGE = 12;

/**
 * year 가 속한 페이지의 첫 해. 페이지는 anchor 부터 12년 단위로 끊는다.
 * 나머지 연산이 음수가 되지 않게 한 번 더 더해 준다 (year 가 anchor 보다 이른 경우)
 */
const getPageStart = (year: number, anchor: number) =>
  year -
  ((((year - anchor) % YEARS_PER_PAGE) + YEARS_PER_PAGE) % YEARS_PER_PAGE);

interface CalendarYearGridProps {
  /** 지금 달력이 보여주는 연도. 처음에는 이 연도가 있는 페이지를 연다 */
  year: number;
  /** 이 날짜가 속한 연도보다 이른 해는 선택할 수 없다 */
  minDate?: Date;
  /** 이 날짜가 속한 연도보다 늦은 해는 선택할 수 없다 */
  maxDate?: Date;
  onSelect: (year: number) => void;
}

/** 연도 선택 화면: 12년씩 보여주고 이전/다음으로 넘긴다 */
export function CalendarYearGrid({
  year,
  minDate,
  maxDate,
  onSelect,
}: CalendarYearGridProps) {
  const minYear = minDate?.getFullYear() ?? -Infinity;
  const maxYear = maxDate?.getFullYear() ?? Infinity;
  // 최소 연도가 있으면 거기서부터 끊어, 선택 불가한 해로 첫 페이지가 채워지지 않게 한다
  const anchor = Number.isFinite(minYear) ? minYear : 0;

  // 어느 12년을 보고 있는지는 이 화면 안에서만 쓰는 값이다
  const [pageStart, setPageStart] = useState(() => getPageStart(year, anchor));
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: YEARS_PER_PAGE }, (_, i) => pageStart + i);

  // 넘어갈 페이지의 모든 해가 선택 불가면 넘기지 못하게 한다
  const hasPrevious = pageStart - 1 >= minYear;
  const hasNext = pageStart + YEARS_PER_PAGE <= maxYear;

  return (
    <div className="flex w-[calc(var(--cell-size)*7)] flex-col gap-2 [--cell-size:--spacing(7)]">
      <div className="flex h-(--cell-size) items-center justify-between">
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="이전 12년"
          disabled={!hasPrevious}
          onClick={() => setPageStart(pageStart - YEARS_PER_PAGE)}
        >
          <PixelIcon name="chevron-left" className="size-4" />
        </Button>
        <span className="text-sm select-none">
          {years[0]} - {years[YEARS_PER_PAGE - 1]}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="다음 12년"
          disabled={!hasNext}
          onClick={() => setPageStart(pageStart + YEARS_PER_PAGE)}
        >
          <PixelIcon name="chevron-right" className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {years.map((y) => (
          <Button
            key={y}
            variant="ghost"
            size="sm"
            disabled={y < minYear || y > maxYear}
            aria-current={y === year ? 'true' : undefined}
            className={cn(
              // 올해: 달력의 오늘과 같은 민트 테두리
              y === thisYear && 'text-primary [--pxb-color:var(--px-mint)]',
              // 지금 보고 있는 해
              y === year && 'bg-primary text-primary-foreground',
            )}
            onClick={() => onSelect(y)}
          >
            {y}
          </Button>
        ))}
      </div>
    </div>
  );
}
