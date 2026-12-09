import type { TicketListResponse } from '@/features/ticket/types.ts';
import { getMainTickets } from '@/features/ticket/utils/mainTickets.ts';

// 서버의 마일스톤 집계와 같은 기준으로 서브태스크는 제외한다
export const getMilestoneTickets = (
  tickets: TicketListResponse[],
  milestoneId: number,
) => {
  return getMainTickets(tickets).filter((t) => t.milestoneId === milestoneId);
};
