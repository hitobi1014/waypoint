import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { TicketListResponse } from '@/features/ticket/types.ts';
import { api } from '@/lib/api.ts';

import { toApiRange } from '@/features/calendar/utils/dateRange.ts';
import type { UpdateTicketDueDateRequest } from '@/features/calendar/types.ts';

interface CalendarTicketsKeyParams {
  projectId?: number;
  start?: Date;
  end?: Date;
  includeSubtasks: boolean;
}
const getCalendarTicketsKey = ({
  projectId,
  start,
  end,
  includeSubtasks,
}: CalendarTicketsKeyParams) => {
  const range = start && end ? toApiRange(start, end) : undefined;
  return [
    'tickets',
    'calendar',
    { projectId, ...range, includeSubtasks },
  ] as const;
};

export const useCalendarTickets = ({
  projectId,
  start,
  end,
  includeSubtasks,
}: CalendarTicketsKeyParams) => {
  const range = start && end ? toApiRange(start, end) : undefined;
  return useQuery<TicketListResponse[]>({
    queryKey: getCalendarTicketsKey({ projectId, start, end, includeSubtasks }),
    queryFn: async () => {
      return api.get<TicketListResponse[]>('/tickets', {
        params: { projectId, ...range, includeSubtasks },
      });
    },
    enabled: start != null && end != null,
    placeholderData: keepPreviousData,
  });
};

export const useUpdateTicketDueDate = ({
  projectId,
  start,
  end,
  includeSubtasks,
}: CalendarTicketsKeyParams) => {
  const queryClient = useQueryClient();
  const key = getCalendarTicketsKey({ projectId, start, end, includeSubtasks });
  return useMutation({
    mutationFn: ({
      ticketId,
      dueDate,
    }: {
      ticketId: number;
      dueDate: string;
    }) =>
      api.patch<void>(`/tickets/${ticketId}/due-date`, {
        dueDate,
      } satisfies UpdateTicketDueDateRequest),

    onMutate: async ({ ticketId, dueDate }) => {
      await queryClient.cancelQueries({ queryKey: key });

      const previous = queryClient.getQueryData<TicketListResponse[]>(key);
      queryClient.setQueryData<TicketListResponse[]>(key, (old) =>
        old?.map((t) => (t.id === ticketId ? { ...t, dueDate } : t)),
      );
      // 요청 중에 월/필터가 바뀌어도 갱신했던 캐시를 되돌리도록 키를 함께 보관
      return { previous, previousKey: key };
    },

    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.previousKey, context.previous);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['tickets', 'detail'],
        refetchType: 'none',
      });
      queryClient.invalidateQueries({
        queryKey: ['tickets'],
        predicate: (query) => query.queryKey[1] !== 'detail',
      });
    },
  });
};
