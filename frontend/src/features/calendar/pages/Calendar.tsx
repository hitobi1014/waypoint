import { CalendarView } from '@/features/calendar/components/CalendarView.tsx';

const Calendar = () => {
  return (
    <div className="p-8">
      <h1 className="text-foreground text-3xl font-bold">Calendar</h1>
      <CalendarView />
    </div>
  );
};

export default Calendar;
