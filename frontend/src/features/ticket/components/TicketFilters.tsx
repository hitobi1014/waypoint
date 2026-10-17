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
import { Plus } from 'lucide-react';
import { TicketPanel } from '@/features/ticket/components/TicketPanel.tsx';

export function TicketFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: projects = [] } = useProjects();
  const projectIdParam = searchParams.get('projectId');
  const projectId = projectIdParam ? Number(projectIdParam) : undefined;

  // 선택한 프로젝트 찾기
  const selectedProject = projects.find((p) => p.id === projectId);
  const displayValue =
    projectId === undefined ? '전체 프로젝트' : selectedProject?.name;

  const handleProjectChange = (value: string | null) => {
    if (!value || value === 'all') {
      searchParams.delete('projectId');
    } else {
      searchParams.set('projectId', value);
    }
    setSearchParams(searchParams);
  };

  return (
    <div className="mt-4 flex items-center gap-4">
      <Select
        value={projectId !== undefined ? String(projectId) : 'all'}
        onValueChange={handleProjectChange}
      >
        <SelectTrigger className="w-64">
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

      {/*TODO 추후 필터 추가: 우선순위 등 */}
      <TicketPanel
        mode="create"
        projectId={projectId}
        trigger={
          <Button>
            <Plus className="h-4 w-4" />새 티켓
          </Button>
        }
      />
    </div>
  );
}
