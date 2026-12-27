import { Select as SelectPrimitive } from '@base-ui/react/select';
import { ChevronDownIcon } from 'lucide-react';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { toast } from '@/components/ui/toast.tsx';
import { useStatusUpdateTicket } from '@/features/ticket/api/useTickets.ts';
import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_OPTIONS,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';

interface TicketStatusSelectProps {
  ticketId: number;
  status: TicketStatus;
}

// 상태 배지를 눌러 바로 바꾼다. 저장 버튼 없이 고르는 즉시 반영한다
export const TicketStatusSelect = ({
  ticketId,
  status,
}: TicketStatusSelectProps) => {
  const updateStatus = useStatusUpdateTicket();

  const handleChange = (next: TicketStatus | null) => {
    if (!next || next === status) return;
    updateStatus.mutate(
      { ticketId, status: next },
      {
        onError: (error) =>
          toast.add({
            type: 'error',
            description: error.message || '상태 변경에 실패했습니다',
            priority: 'high',
          }),
      },
    );
  };

  return (
    <Select
      value={status}
      onValueChange={handleChange}
      disabled={updateStatus.isPending}
    >
      {/* 배지 모양을 그대로 쓰려고 기본 SelectTrigger 대신 직접 감싼다. 모바일 터치 영역은 44px */}
      <SelectPrimitive.Trigger
        aria-label="상태 변경"
        className="flex w-fit cursor-pointer items-center outline-offset-2 outline-(--px-mint) focus-visible:outline-2 max-md:min-h-11"
      >
        <PixelBadge status={status} className="h-8 px-3">
          <ChevronDownIcon aria-hidden="true" className="size-4" />
        </PixelBadge>
      </SelectPrimitive.Trigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-44"
      >
        {TICKET_STATUS_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 self-center',
                TICKET_STATUS_CONFIG[option.value].dotClassName,
              )}
            />
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
