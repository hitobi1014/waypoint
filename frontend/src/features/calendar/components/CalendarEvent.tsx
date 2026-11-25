import type {
  CalendarEventExtendedProps,
  CalendarEventProps,
} from '@/features/calendar/types.ts';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { TICKET_BAR_CONFIG } from '@/features/calendar/constants/priorityStyle.ts';
import { cn } from '@/lib/utils.ts';

export const CalendarEvent = ({ arg }: CalendarEventProps) => {
  const { priority, parentTicketTitle, status, isSubtask } = arg.event
    .extendedProps as CalendarEventExtendedProps;
  const title = arg.event.title;

  return (
    <div
      // 호버 시 툴팁: 서브태스크는 `부모 › 서브태스크`
      title={
        isSubtask && parentTicketTitle
          ? `${parentTicketTitle} › ${title}`
          : title
      }
      className={cn(
        'flex w-full cursor-pointer items-center gap-1 overflow-hidden rounded-sm border-l-4 px-1.5 py-0.5 text-xs',
        TICKET_PRIORITY_CONFIG[priority].badgeClassName, // 칩 배경/글자
        TICKET_BAR_CONFIG[priority].barClassName, // 왼쪽 막대
        isSubtask && 'border border-dashed', // 서브태스크: 점선 칩
        status === 'DONE' && 'line-through opacity-60', // 완료: 취소선 + 흐리게
      )}
    >
      {isSubtask && <span aria-hidden>↳</span>}
      <span className="truncate">{title}</span>
    </div>
  );
};
