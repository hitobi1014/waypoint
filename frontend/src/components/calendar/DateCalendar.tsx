import * as React from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { MonthCaptionProps } from 'react-day-picker';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { CalendarMonthGrid } from '@/components/calendar/CalendarMonthGrid.tsx';
import { CalendarYearGrid } from '@/components/calendar/CalendarYearGrid.tsx';

/** 달력 화면: 날짜 / 연도 선택 / 월 선택 */
type CalendarView = 'day' | 'years' | 'months';

interface DateCalendarProps {
  selected?: Date;
  /** 날짜 화면이 보여주는 달 (없으면 선택한 날이나 오늘이 있는 달) */
  month?: Date;
  onMonthChange: (month: Date) => void;
  onSelect: (date: Date | undefined) => void;
  minDate?: Date;
  maxDate?: Date;
}

/**
 * 날짜 달력 + 연도/월 선택 화면.
 * 헤더("2026년 12월")를 누르면 연도 선택 → 월 선택 → 날짜 순으로 이동한다.
 */
export function DateCalendar({
  selected,
  month,
  onMonthChange,
  onSelect,
  minDate,
  maxDate,
}: DateCalendarProps) {
  const [view, setView] = React.useState<CalendarView>('day');
  // 월 선택 화면에서 보여줄 연도 (연도 선택 화면에서 고른 값)
  const [pickerYear, setPickerYear] = React.useState(() =>
    (selected ?? new Date()).getFullYear(),
  );
  const shownMonth = month ?? selected ?? new Date();

  // DayPicker 의 헤더를 누를 수 있는 버튼으로 바꾼다
  const components = React.useMemo(
    () => ({
      MonthCaption: ({
        calendarMonth,
        className,
        style,
      }: MonthCaptionProps) => (
        <div className={className} style={style}>
          <Button variant="ghost" size="xs" onClick={() => setView('years')}>
            {format(calendarMonth.date, 'yyyy년 M월', { locale: ko })}
            <PixelIcon name="chevron-down" className="size-4" />
          </Button>
        </div>
      ),
    }),
    [],
  );

  if (view === 'years') {
    return (
      <div className="p-2">
        <CalendarYearGrid
          year={shownMonth.getFullYear()}
          minDate={minDate}
          maxDate={maxDate}
          onSelect={(year) => {
            setPickerYear(year);
            setView('months');
          }}
        />
      </div>
    );
  }

  if (view === 'months') {
    return (
      <div className="p-2">
        <CalendarMonthGrid
          year={pickerYear}
          currentMonth={shownMonth}
          minDate={minDate}
          maxDate={maxDate}
          onSelect={(monthIndex) => {
            onMonthChange(new Date(pickerYear, monthIndex, 1));
            setView('day');
          }}
          onYearClick={() => setView('years')}
        />
      </div>
    );
  }

  return (
    <Calendar
      mode="single"
      locale={ko}
      components={components}
      selected={selected}
      month={month}
      disabled={[
        ...(minDate ? [{ before: minDate }] : []),
        ...(maxDate ? [{ after: maxDate }] : []),
      ]}
      onMonthChange={onMonthChange}
      onSelect={onSelect}
    />
  );
}
