import * as React from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';

import { DateCalendar } from '@/components/calendar/DateCalendar.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { format, isValid, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';

function formatDate(date: Date | undefined) {
  if (!date) {
    return '';
  }

  return format(date, 'PPP', { locale: ko });
}

/**
 * 입력 문자열을 로컬 날짜로 변환한다.
 * - `new Date('yyyy-MM-dd')`는 UTC 자정으로 해석되어 달력 선택값(로컬 00:00)과 어긋나므로 parseISO를 먼저 사용한다.
 */
function parseInputDate(text: string): Date {
  const iso = parseISO(text);
  return isValid(iso) ? iso : new Date(text);
}

function isValidDate(date: Date | undefined) {
  if (!date) {
    return false;
  }
  return !isNaN(date.getTime());
}

interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  /** 선택 가능한 가장 이른 날짜 (달력에서만 제한, 직접 입력은 폼 검증에서 처리) */
  minDate?: Date;
  /** 선택 가능한 가장 늦은 날짜 */
  maxDate?: Date;
  /** 선행 조건이 채워지기 전까지 입력과 달력을 막는다 */
  disabled?: boolean;
}

// 값이 없을 때 달력이 처음 열리는 달: 오늘이 선택 가능 범위 밖이면 가장 가까운 경계로 이동
function getInitialMonth(minDate?: Date, maxDate?: Date) {
  const today = new Date();
  if (minDate && today < minDate) return minDate;
  if (maxDate && today > maxDate) return maxDate;
  return undefined;
}

export function CustomDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const date = value;
  const [month, setMonth] = React.useState<Date | undefined>(
    date ?? getInitialMonth(minDate, maxDate),
  );
  const [inputValue, setInputValue] = React.useState(formatDate(date));

  return (
    <InputGroup>
      <InputGroupInput
        value={inputValue}
        placeholder="날짜 선택"
        disabled={disabled}
        onChange={(e) => {
          const newDate = parseInputDate(e.target.value);
          setInputValue(e.target.value);
          if (e.target.value === '') {
            onChange?.(undefined);
          } else if (isValidDate(newDate)) {
            onChange?.(newDate);
            setMonth(newDate);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      />
      <InputGroupAddon align="inline-end">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <InputGroupButton
                id="date-picker"
                variant="ghost"
                size="icon-xs"
                aria-label="Select date"
                disabled={disabled}
              >
                <PixelIcon name="calendar" className="size-4" />
                <span className="sr-only">Select date</span>
              </InputGroupButton>
            }
          />
          <PopoverContent
            className="w-auto overflow-hidden p-0"
            align="end"
            alignOffset={-8}
            sideOffset={10}
          >
            <DateCalendar
              selected={date}
              month={month}
              onMonthChange={setMonth}
              minDate={minDate}
              maxDate={maxDate}
              onSelect={(selectedDate) => {
                onChange?.(selectedDate);
                setInputValue(formatDate(selectedDate));
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  );
}
