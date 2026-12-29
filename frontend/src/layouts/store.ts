import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LayoutUIStore {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const useLayoutUIStore = create<LayoutUIStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    { name: 'layout-ui-store' },
  ),
);
