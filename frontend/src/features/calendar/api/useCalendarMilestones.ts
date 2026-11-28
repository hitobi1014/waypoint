import { useQueries } from '@tanstack/react-query';
import { milestonesQueryOptions } from '@/features/milestone/api/useMilestones.ts';
import type { TicketListResponse } from '@/features/ticket/types.ts';

/** 캘린더에 보이는 티켓들의 마일스톤을 프로젝트별로 조회해 id로 찾을 수 있게 만든다 */
export const useCalendarMilestones = (tickets: TicketListResponse[]) => {
  const projectIds = [
    ...new Set(
      tickets.filter((t) => t.milestoneId != null).map((t) => t.projectId),
    ),
  ];
  const results = useQueries({
    queries: projectIds.map((id) => milestonesQueryOptions(id)),
  });

  return new Map(results.flatMap((r) => r.data ?? []).map((m) => [m.id, m]));
};
