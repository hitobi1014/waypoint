import type { CalendarOptions } from '@fullcalendar/core';
import { format } from 'date-fns';
import type { CalendarEventExtendedProps } from '@/features/calendar/types.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import { getDueDateRange } from '@/features/ticket/utils/dueDateRange.ts';

const toDateString = (date: Date) => format(date, 'yyyy-MM-dd');

/**
 * 드롭 가능한 칸인지 판단하는 `eventAllow`를 만든다.
 * - 티켓 수정 폼과 같은 범위: 오늘 이후 + 마일스톤 기간 (`getDueDateRange`)
 * - 서브태스크는 부모 마감일 이후 불가 (같은 날은 허용)
 * - 마일스톤이 있는데 아직 조회되지 않았으면 기간을 알 수 없으므로 막는다
 */
export const createAllowEventDrop =
  (
    milestones: Map<number, Milestone>,
  ): NonNullable<CalendarOptions['eventAllow']> =>
  (dropInfo, draggedEvent) => {
    if (!draggedEvent) return true;
    const { milestoneId, parentTicketDueDate } =
      draggedEvent.extendedProps as CalendarEventExtendedProps;

    const milestone =
      milestoneId != null ? milestones.get(milestoneId) : undefined;
    if (milestoneId != null && !milestone) return false;

    // 'yyyy-MM-dd' 문자열은 사전순 비교가 날짜 비교와 같다
    const date = toDateString(dropInfo.start);
    const { minDate, maxDate } = getDueDateRange(milestone);

    if (date < toDateString(minDate)) return false;
    if (maxDate && date > toDateString(maxDate)) return false;
    return !parentTicketDueDate || date <= parentTicketDueDate;
  };
