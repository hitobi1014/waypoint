import { MultiSelectFilter } from '@/features/ticket/components/filter/MultiSelectFilter.tsx';
import { TICKET_STATUS_OPTIONS } from '@/features/ticket/constants/ticketStatus.ts';
import { TICKET_PRIORITY_OPTIONS } from '@/features/ticket/constants/ticketPriority.ts';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { LabelFilter } from '@/features/ticket/components/filter/LabelFilter.tsx';
import type {
  TicketFilters,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { SubtaskToggle } from '@/features/ticket/components/filter/SubtaskToggle.tsx';
import { useMemo } from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { countByFilterOption } from '@/features/ticket/utils/countByFilterOption.ts';

interface TicketFilterBarProps {
  tickets: TicketListResponse[]; // 검색만 적용하고 필터는 적용하기 전 목록 (옵션별 개수 계산용)
  value: TicketFilters;
  onChange: (next: TicketFilters) => void;
}

export const TicketFilterBar = ({
  tickets,
  value,
  onChange,
}: TicketFilterBarProps) => {
  const counts = useMemo(
    () => countByFilterOption(tickets, value),
    [tickets, value],
  );

  const activeCount =
    value.status.length + value.priority.length + value.label.length;

  const isSearching = value.search.trim() !== '';

  const filters = (
    <>
      <MultiSelectFilter
        label="상태"
        options={TICKET_STATUS_OPTIONS}
        selected={value.status}
        onChange={(status) => onChange({ ...value, status })}
        getCount={(status) => counts.status[status] ?? 0}
        renderOption={(option) => <PixelBadge status={option.value} />}
      />
      <MultiSelectFilter
        label={'우선순위'}
        options={TICKET_PRIORITY_OPTIONS}
        selected={value.priority}
        onChange={(priority) => onChange({ ...value, priority })}
        getCount={(priority) => counts.priority[priority] ?? 0}
        renderOption={(option) => <PixelBadge priority={option.value} />}
      />
      <LabelFilter
        selected={value.label}
        onChange={(label) => onChange({ ...value, label })}
        getCount={(labelId) => counts.label[labelId] ?? 0}
      />
    </>
  );

  return (
    <>
      {/* 데스크톱: 필터를 한 줄로 나열 */}
      <div className="flex items-center gap-4 max-md:hidden">
        <div>{filters}</div>
        <SubtaskToggle isSearching={isSearching} />
      </div>

      {/* 모바일: 버튼 하나로 모아 바텀 시트에서 선택 */}
      <Sheet>
        <SheetTrigger
          render={<Button variant="outline" className="md:hidden" />}
        >
          <PixelIcon name="filter" className="size-4" />
          필터
          {activeCount > 0 && <Badge>{activeCount}</Badge>}
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader>
            <SheetTitle>필터</SheetTitle>
          </SheetHeader>
          <div className="flex flex-wrap gap-2 px-4">{filters}</div>
          <div className="px-4 pb-4">
            <SubtaskToggle isSearching={isSearching} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
