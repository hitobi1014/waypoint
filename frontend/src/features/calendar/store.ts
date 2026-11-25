import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CalendarUIStore {
  includeSubtasks: boolean;
  setIncludeSubtasks: (includeSubtasks: boolean) => void;
}

export const useCalendarUIStore = create<CalendarUIStore>()(
  persist(
    (set) => ({
      includeSubtasks: false,
      setIncludeSubtasks: (includeSubtasks) =>
        set(() => ({ includeSubtasks: includeSubtasks })),
    }),
    { name: 'calendar-ui-store' },
  ),
);
