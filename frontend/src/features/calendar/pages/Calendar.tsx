import { CalendarView } from '@/features/calendar/components/CalendarView.tsx';

const Calendar = () => {
  return (
    // 화면 높이를 꽉 채우고, 남는 높이를 캘린더가 쓴다 (페이지 스크롤 방지)
    <div className="flex h-full flex-col gap-4 p-8">
      <h1 className="text-foreground text-3xl font-bold">캘린더</h1>
      <CalendarView />
    </div>
  );
};

export default Calendar;
