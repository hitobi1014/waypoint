import type { TicketListResponse } from '@/features/ticket/types.ts';
import { getMainTickets } from '@/features/ticket/utils/mainTickets.ts';

/**
 * 목록에 보여 줄 대상. 끝난 서브태스크는 항상 숨기고, 나머지 서브태스크는 showSubtasks 일 때만 넣는다.
 */
export const getVisibleTickets = (
  tickets: TicketListResponse[],
  showSubtasks: boolean,
) =>
  showSubtasks
    ? tickets.filter((t) => t.parentTicketId == null || t.status !== 'DONE')
    : getMainTickets(tickets);

/**
 * 서브태스크를 부모 바로 아래로 옮긴다. 서버의 position 은 서브태스크끼리만 이어지는 순서라
 * 그대로 두면 부모와 상관없는 자리에 섞인다. 부모가 목록에 없으면 맨 뒤에 둔다.
 */
export const placeSubtasksUnderParent = (tickets: TicketListResponse[]) => {
  const mainTickets = getMainTickets(tickets);
  if (mainTickets.length === tickets.length) return tickets;

  const mainIds = new Set(mainTickets.map((t) => t.id));
  const childrenByParent = new Map<number, TicketListResponse[]>();
  const orphans: TicketListResponse[] = [];
  for (const ticket of tickets) {
    if (ticket.parentTicketId == null) continue;
    if (!mainIds.has(ticket.parentTicketId)) {
      orphans.push(ticket);
      continue;
    }
    const siblings = childrenByParent.get(ticket.parentTicketId) ?? [];
    childrenByParent.set(ticket.parentTicketId, [...siblings, ticket]);
  }

  return [
    ...mainTickets.flatMap((t) => [t, ...(childrenByParent.get(t.id) ?? [])]),
    ...orphans,
  ];
};
