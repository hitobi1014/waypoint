import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { TicketListResponse } from '@/features/ticket/types.ts';
import { api } from '@/lib/api.ts';

import { toApiRange } from '@/features/calendar/utils/dateRange.ts';

export const useCalendarTickets = ({
  projectId,
  start,
  end,
  includeSubtasks,
}: {
  projectId?: number;
  start?: Date;
  end?: Date;
  includeSubtasks: boolean;
}) => {
  const range = start && end ? toApiRange(start, end) : undefined;

  return useQuery<TicketListResponse[]>({
    queryKey: ['tickets', 'calendar', { projectId, ...range, includeSubtasks }],
    queryFn: async () => {
      return api.get<TicketListResponse[]>('/tickets', {
        params: { projectId, ...range, includeSubtasks },
      });
    },
    enabled: start != null && end != null,
    placeholderData: keepPreviousData,
  });
};
