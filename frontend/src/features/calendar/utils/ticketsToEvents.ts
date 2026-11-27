import type { TicketListResponse } from '@/features/ticket/types.ts';
import type { EventInput } from '@fullcalendar/core';
import type { CalendarEventExtendedProps } from '@/features/calendar/types.ts';

/**
 * 티켓 목록 응답을 FullCalendar 이벤트(`events` prop)로 변환한다.
 *
 * - `dueDate`가 없는 티켓은 달력에 찍을 날짜가 없으므로 제외한다.
 *   (`flatMap`에서 `[]`를 반환하면 해당 항목이 결과에서 빠진다. filter + map을 한 번에 처리)
 * - `allDay: true`로 시간 없는 날짜(`yyyy-MM-dd`)가 타임존 때문에 하루 밀리는 것을 막는다.
 * - `id`는 FullCalendar가 문자열을 요구해서 `String()`으로 변환한다.
 * - 이벤트 렌더링(`eventContent`)과 클릭(`eventClick`)에서 쓸 값은 `extendedProps`에 담는다.
 *   - `ticketId`: 클릭 시 `/tickets/:id` 이동용 (숫자 id를 그대로 보관)
 *   - `priority`, `status`: 우선순위 색 막대, DONE 취소선 표시용
 *   - `isSubtask`: `parentTicketId`가 있으면 서브태스크로 판단
 *   - `parentTicketTitle`: 서브태스크 호버 시 `부모 › 서브태스크` 표기용
 *   - `milestoneId`: 마일스톤 기간 밖으로 드롭하지 못하게 막는 용도
 *   - `parentTicketDueDate`: 부모 마감일 이후로 드롭하지 못하게 막는 용도
 *
 * 정렬은 하지 않는다. 같은 날 부모 티켓이 서브태스크보다 먼저 오게 하는 건
 * FullCalendar의 `eventOrder` 옵션 또는 별도 정렬로 처리해야 한다.
 *
 * @param tickets `GET /tickets` 응답 (캘린더용 기간 조회 결과)
 * @returns FullCalendar `EventInput[]`
 */
export const ticketsToEvents = (
  tickets: TicketListResponse[],
): EventInput[] => {
  return tickets.flatMap((ticket) => {
    if (ticket.dueDate == null) return [];

    return [
      {
        id: String(ticket.id),
        title: ticket.title,
        start: ticket.dueDate,
        allDay: true,
        startEditable: ticket.status !== 'DONE',
        extendedProps: {
          ticketId: ticket.id,
          priority: ticket.priority,
          status: ticket.status,
          milestoneId: ticket.milestoneId,
          isSubtask: ticket.parentTicketId != null,
          parentTicketTitle: ticket.parentTicketTitle,
          parentTicketDueDate: ticket.parentTicketDueDate,
        } satisfies CalendarEventExtendedProps,
      },
    ];
  });
};
