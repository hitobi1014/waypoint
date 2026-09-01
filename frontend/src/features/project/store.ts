import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ViewMode = 'grid' | 'list';

interface ProjectUIStore {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

export const useProjectUIStore = create<ProjectUIStore>()(
  persist(
    (set) => ({
      viewMode: 'grid',
      setViewMode: (mode) => set(() => ({ viewMode: mode })),
    }),
    { name: 'project-ui-store' },
  ),
);
