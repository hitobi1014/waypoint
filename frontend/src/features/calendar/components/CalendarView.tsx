import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useCalendarTickets,
  useUpdateTicketDueDate,
} from '@/features/calendar/api/useCalendarTickets.ts';
import { useProjects } from '@/features/project/api/useProjects.ts';
import type { CalendarViewType } from '@/features/calendar/types.ts';
import { CalendarToolbar } from '@/features/calendar/components/CalendarToolbar.tsx';
import FullCalendar from '@fullcalendar/react';
import koLocale from '@fullcalendar/core/locales/ko';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';
import { ticketsToEvents } from '@/features/calendar/utils/ticketsToEvents.ts';
import { compareParentFirst } from '@/features/calendar/utils/eventOrder.ts';
import { createAllowEventDrop } from '@/features/calendar/utils/allowEventDrop.ts';
import { useCalendarMilestones } from '@/features/calendar/api/useCalendarMilestones.ts';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/toast.tsx';
import { CalendarEvent } from '@/features/calendar/components/CalendarEvent.tsx';
import { useCalendarAutoSize } from '@/features/calendar/hooks/useCalendarAutoSize.ts';
import { useCalendarUIStore } from '@/features/calendar/store.ts';
import '@/features/calendar/calendar.css';
import type { EventDropArg } from '@fullcalendar/core';

interface Range {
  start: Date;
  end: Date;
}

export const CalendarView = () => {
  const isMobile = useIsMobile();
  // 모바일은 목록 뷰로 시작한다 (월 칸이 너무 작다). 이후 전환은 사용자가 한다
  const [view, setView] = useState<CalendarViewType>(
    isMobile ? 'listWeek' : 'dayGridMonth',
  );
  const [projectId, setProjectId] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState<string>('');
  const [range, setRange] = useState<Range | undefined>();

  const includeSubtasks = useCalendarUIStore((s) => s.includeSubtasks);
  const setIncludeSubtasks = useCalendarUIStore((s) => s.setIncludeSubtasks);

  const ref = useRef<FullCalendar>(null);
  const containerRef = useCalendarAutoSize(ref);
  const navigate = useNavigate();

  // 기본값(= [])을 구조분해에서 주면 data가 없을 때 렌더링마다 새 배열이 생긴다.
  // data 자체는 TanStack Query가 같은 참조를 유지하므로 useMemo의 의존성으로 쓴다.
  const { data, isError } = useCalendarTickets({
    projectId,
    ...range,
    includeSubtasks,
  });
  const updateDueDate = useUpdateTicketDueDate({
    projectId,
    start: range?.start,
    end: range?.end,
    includeSubtasks,
  });

  const onEventDrop = async (info: EventDropArg) => {
    const ticketId = Number(info.event.id);
    const dueDate = info.event.startStr;

    try {
      await updateDueDate.mutateAsync({ ticketId, dueDate });
    } catch (error: unknown) {
      // 화면 롤백은 훅의 onError가 캐시를 되돌리면 events를 통해 반영된다
      toast.add({
        type: 'error',
        title: '날짜 이동 실패',
        description:
          error instanceof Error ? error.message : '마감일 변경 실패',
        priority: 'high',
      });
    }
  };

  // data가 바뀔 때만 변환 → FullCalendar가 같은 events 참조를 받아 불필요하게 다시 그리지 않는다
  const events = useMemo(() => ticketsToEvents(data ?? []), [data]);
  const { data: projects = [] } = useProjects();
  const milestones = useCalendarMilestones(data ?? []);

  const displayProjects: { id: string; name: string }[] = projects.map((p) => ({
    id: String(p.id),
    name: p.name,
  }));

  useEffect(() => {
    if (isError) {
      toast.add({
        type: 'error',
        title: '캘린더 티켓 조회 오류',
        description: '티켓 조회하는 도중 오류가 발생했습니다',
        priority: 'high',
      });
    }
  }, [isError]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/*  헤더*/}
      <CalendarToolbar
        title={title}
        view={view}
        onViewChange={(next) => {
          setView(next);
          ref.current?.getApi().changeView(next);
        }}
        projects={displayProjects}
        projectId={projectId?.toString()}
        onProjectChange={(value) => {
          // all이면
          if (!value) return;
          if (value === 'all') {
            setProjectId(undefined);
            return;
          }
          setProjectId(Number(value));
        }}
        includeSubtasks={includeSubtasks}
        onIncludeSubtasksChange={setIncludeSubtasks}
        onPrev={() => ref.current?.getApi().prev()}
        onNext={() => ref.current?.getApi().next()}
        onToday={() => ref.current?.getApi().today()}
      />
      {/*  컨텐츠*/}
      <div
        ref={containerRef}
        className="calendar min-h-0 flex-1 md:min-h-[28rem]"
      >
        <FullCalendar
          ref={ref}
          plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
          longPressDelay={300} // 터치에서 길게 눌러야 드래그: 스크롤과 충돌 방지
          editable={true}
          eventDurationEditable={false}
          eventAllow={createAllowEventDrop(milestones)}
          eventDrop={onEventDrop}
          initialView={view}
          headerToolbar={false} // 기존 툴바 OFF, 자체 header 사용
          firstDay={0} // 일요일 시작
          fixedWeekCount={false} // 월에 따라 5주 또는 6주만 그림
          datesSet={(arg) => {
            setRange({ start: arg.start, end: arg.end });
            setTitle(arg.view.title);
          }}
          locale={koLocale}
          events={events}
          eventOrder={compareParentFirst} // 같은 날: 부모 먼저 → 같으면 제목순
          eventBackgroundColor="transparent"
          eventBorderColor="transparent"
          eventContent={(arg) => <CalendarEvent arg={arg} />}
          eventClick={(arg) => navigate(`/tickets/${arg.event.id}`)}
          height="100%" // 부모(.calendar) 높이에 맞춰 주 칸이 균등 분배 → 페이지 스크롤 없음
          dayMaxEvents={isMobile ? 2 : true} // 데스크톱: 칸 높이만큼, 모바일: 2개까지 보이고 나머지는 +N more
        />
      </div>
    </div>
  );
};
