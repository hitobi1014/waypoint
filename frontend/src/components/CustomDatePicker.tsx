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
import { parseTypedDate, toApiDate } from '@/utils/dateUtils.ts';

// 입력란에는 항상 yyyy-MM-dd로 보여준다
const formatDate = (date: Date | undefined) => toApiDate(date) ?? '';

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
          const text = e.target.value;
          setInputValue(text);
          if (text.trim() === '') {
            onChange?.(undefined);
            return;
          }
          const newDate = parseTypedDate(text);
          if (newDate) {
            onChange?.(newDate);
            setMonth(newDate);
          }
        }}
        // 입력을 마치면 실제로 저장될 값으로 맞춘다 (260130 → 2026-01-30, 날짜가 아니면 이전 값)
        onBlur={() => setInputValue(formatDate(date))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setInputValue(formatDate(date));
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
