import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EMPTY_TICKET_FILTERS,
  type TicketFilters,
} from '@/features/ticket/types.ts';

type TicketViewMode = 'board' | 'list';

interface TicketUIStore {
  viewMode: TicketViewMode;
  setViewMode: (mode: TicketViewMode) => void;
}

export const useTicketUIStore = create<TicketUIStore>()(
  persist(
    (set) => ({
      viewMode: 'board',
      setViewMode: (mode) => set(() => ({ viewMode: mode })),
    }),
    { name: 'ticket-ui-store' },
  ),
);

interface TicketFilterStore {
  filters: TicketFilters;
  setFilters: (filters: TicketFilters) => void;
}

// 상세/수정 페이지에 다녀와도 목록 필터가 유지되도록 컴포넌트 밖에서 보관한다.
// persist를 쓰지 않으므로 새로고침하면 초기화된다.
export const useTicketFilterStore = create<TicketFilterStore>()((set) => ({
  filters: EMPTY_TICKET_FILTERS,
  setFilters: (filters) => set({ filters }),
}));
