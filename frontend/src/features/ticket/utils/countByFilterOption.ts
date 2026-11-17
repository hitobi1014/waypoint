import type {
  TicketFilters,
  TicketListResponse,
} from '@/features/ticket/types.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';
import { filterTickets } from '@/features/ticket/utils/filterTickets.ts';

export interface FilterOptionCounts {
  status: Partial<Record<TicketStatus, number>>;
  priority: Partial<Record<TicketPriority, number>>;
  label: Record<number, number>;
}

/*
  옵션 옆 숫자 = "다른 필터는 유지하고, 이 항목을 골랐을 때 보이는 티켓 수"
  그래서 각 필터는 자기 자신만 비운 상태로 filterTickets를 돌린 뒤 센다.
  tickets는 반드시 필터 적용 전 원본이어야 한다.
 */
export const countByFilterOption = (
  tickets: TicketListResponse[],
  filters: TicketFilters,
): FilterOptionCounts => {
  const counts: FilterOptionCounts = { status: {}, priority: {}, label: {} };

  for (const ticket of filterTickets(
    tickets,
    [],
    filters.priority,
    filters.label,
  )) {
    counts.status[ticket.status] = (counts.status[ticket.status] ?? 0) + 1;
  }

  for (const ticket of filterTickets(
    tickets,
    filters.status,
    [],
    filters.label,
  )) {
    counts.priority[ticket.priority] =
      (counts.priority[ticket.priority] ?? 0) + 1;
  }

  // 티켓 하나가 라벨 여러 개를 가질 수 있어서 라벨별 합은 티켓 수보다 클 수 있다.
  for (const ticket of filterTickets(
    tickets,
    filters.status,
    filters.priority,
    [],
  )) {
    for (const label of ticket.labels) {
      counts.label[label.id] = (counts.label[label.id] ?? 0) + 1;
    }
  }

  return counts;
};
