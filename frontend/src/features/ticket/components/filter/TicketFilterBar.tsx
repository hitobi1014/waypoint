import { MultiSelectFilter } from '@/features/ticket/components/filter/MultiSelectFilter.tsx';
import { TICKET_STATUS_OPTIONS } from '@/features/ticket/constants/ticketStatus.ts';
import { TICKET_PRIORITY_OPTIONS } from '@/features/ticket/constants/ticketPriority.ts';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { LabelFilter } from '@/features/ticket/components/filter/LabelFilter.tsx';
import type {
  TicketFilters,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import { useMemo } from 'react';
import { countByFilterOption } from '@/features/ticket/utils/countByFilterOption.ts';

interface TicketFilterBarProps {
  tickets: TicketListResponse[]; // 필터 적용 전 원본 (옵션별 개수 계산용)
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

  return (
    <div>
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
    </div>
  );
};
