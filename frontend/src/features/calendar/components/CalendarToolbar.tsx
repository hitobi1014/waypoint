import {
  type CalendarViewType,
  isCalendarView,
} from '@/features/calendar/types.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { usePageShortcuts } from '@/hooks/usePageShortcuts.ts';

interface CalendarToolbarProps {
  title: string; // 년월 표기, ex. 2026년 11월
  view: CalendarViewType;
  onViewChange: (view: CalendarViewType) => void;
  // 프로젝트
  projects: { id: string; name: string }[];
  projectId: string | undefined;
  onProjectChange: (projectId: string) => void;
  // 서브태스크 포함 여부
  includeSubtasks: boolean;
  onIncludeSubtasksChange: (includeSubtasks: boolean) => void;
  // 날짜 이동 버튼
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

/**
 * 프로젝트 선택, 이전/다음/오늘, 월․주 전환, 서브태스크 토글
 */
export const CalendarToolbar = ({
  title,
  view,
  onViewChange,
  projects,
  projectId,
  onProjectChange,
  includeSubtasks,
  onIncludeSubtasksChange,
  onPrev,
  onNext,
  onToday,
}: CalendarToolbarProps) => {
  usePageShortcuts([
    { code: 'ArrowLeft', keyText: '←', label: '이전 기간', action: onPrev },
    { code: 'ArrowRight', keyText: '→', label: '다음 기간', action: onNext },
    { code: 'KeyT', keyText: 'T', label: '오늘로 이동', action: onToday },
  ]);

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        {/*  프로젝트 선택*/}
        <Select
          value={projectId !== undefined ? projectId : 'all'}
          onValueChange={(value) => {
            if (value) onProjectChange(value);
          }}
        >
          <SelectTrigger className="min-w-0 max-md:w-full md:min-w-36">
            <SelectValue>
              {projectId
                ? projects.find((p) => p.id === projectId)?.name
                : '전체 프로젝트'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectItem value={'all'}>전체 프로젝트</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/*  날짜이동 버튼 이전/다음, 오늘*/}
        <div className="flex items-center gap-x-1.5">
          <Button variant="outline" size="icon" onClick={onPrev}>
            <PixelIcon name="chevron-left" />
          </Button>
          <Button variant="outline" size="icon" onClick={onNext}>
            <PixelIcon name="chevron-right" />
          </Button>
          <Button onClick={onToday}>오늘</Button>
        </div>
        {/*  날짜 표기 년,월*/}
        <h3 className="text-primary">{title}</h3>
      </div>
      <div className="flex items-center justify-between gap-x-4">
        {/*  서브태스크 스위치*/}
        <div className="flex items-center space-x-2">
          <Switch
            id="subtask-view-mode"
            checked={includeSubtasks}
            onCheckedChange={onIncludeSubtasksChange}
          />
          <Label htmlFor="subtask-view-mode">서브태스크 표시</Label>
        </div>
        {/*  월간/주간 토글*/}
        <ToggleGroup
          value={[view]}
          onValueChange={(next) => {
            const nextView = next[0];
            if (isCalendarView(nextView)) onViewChange(nextView);
          }}
        >
          <ToggleGroupItem value="dayGridMonth">월간</ToggleGroupItem>
          <ToggleGroupItem value="dayGridWeek" className="max-md:hidden">
            주간
          </ToggleGroupItem>
          {/* 모바일 전용: 월 칸이 작아 목록 뷰를 함께 제공 */}
          <ToggleGroupItem value="listWeek" className="md:hidden">
            목록
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
};
