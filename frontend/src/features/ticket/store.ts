import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
