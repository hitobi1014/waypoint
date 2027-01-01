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
  /** 목록에 서브태스크도 보여줄지. 검색 중에는 이 값과 상관없이 보여준다 */
  showSubtasks: boolean;
  setShowSubtasks: (showSubtasks: boolean) => void;
  /** 마지막으로 본 프로젝트. undefined 는 '전체 프로젝트' */
  lastProjectId?: number;
  setLastProjectId: (projectId?: number) => void;
}

export const useTicketUIStore = create<TicketUIStore>()(
  persist(
    (set) => ({
      viewMode: 'board',
      setViewMode: (mode) => set(() => ({ viewMode: mode })),
      showSubtasks: false,
      setShowSubtasks: (showSubtasks) => set({ showSubtasks }),
      setLastProjectId: (projectId) => set({ lastProjectId: projectId }),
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
