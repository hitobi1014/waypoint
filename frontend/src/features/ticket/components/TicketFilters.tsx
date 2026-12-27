import { useSearchParams } from 'react-router-dom';
import { useProjects } from '@/features/project/api/useProjects.ts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { useTicketUIStore } from '@/features/ticket/store.ts';
import { getToggleButtonClass } from '@/components/common/styles.ts';

interface TicketFiltersProps {
  onCreate: () => void;
}

export const TicketFilters = ({ onCreate }: TicketFiltersProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: projects = [] } = useProjects();
  const projectId = useProjectIdParam();
  const { viewMode, setViewMode, setLastProjectId } = useTicketUIStore();

  // 선택한 프로젝트 찾기
  const selectedProject = projects.find((p) => p.id === projectId);
  const displayValue =
    projectId === undefined ? '전체 프로젝트' : selectedProject?.name;

  const handleProjectChange = (value: string | null) => {
    if (!value || value === 'all') {
      // 저장한 값을 지우지 않으면 직전 프로젝트로 다시 돌아간다
      setLastProjectId(undefined);
      searchParams.delete('projectId');
    } else {
      searchParams.set('projectId', value);
    }
    setSearchParams(searchParams);
  };

  return (
    <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
      <Select
        value={projectId !== undefined ? String(projectId) : 'all'}
        onValueChange={handleProjectChange}
      >
        <SelectTrigger className="w-full md:w-64">
          <SelectValue placeholder="프로젝트 선택">{displayValue}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectItem value="all">전체 프로젝트</SelectItem>
          {projects.map((project) => (
            <SelectItem key={project.id} value={String(project.id)}>
              {project.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center justify-between gap-4">
        <div className="bg-px-inset pixel-border pixel-border-strong flex gap-1 p-1">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={getToggleButtonClass(viewMode === 'board')}
          >
            <PixelIcon name="layout" className="size-4" />
            칸반보드
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={getToggleButtonClass(viewMode === 'list')}
          >
            <PixelIcon name="list" className="size-4" />
            리스트
          </button>
        </div>
        {/*TODO 추후 필터 추가: 우선순위 등 */}
        <Button onClick={onCreate}>
          <PixelIcon name="plus" className="size-4" />새 티켓
        </Button>
      </div>
    </div>
  );
};
