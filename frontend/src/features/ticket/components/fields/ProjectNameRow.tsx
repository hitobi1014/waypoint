import { useProjects } from '@/features/project/api/useProjects.ts';

interface ProjectNameRowProps {
  projectId?: number | null;
}

// 프로젝트를 바꿀 수 없을 때(수정, 서브태스크 생성) 선택란 대신 보여주는 한 줄
export const ProjectNameRow = ({ projectId }: ProjectNameRowProps) => {
  const { data: projects = [] } = useProjects();
  const name = projects.find((project) => project.id === projectId)?.name;

  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground shrink-0">프로젝트</span>
      <span className="min-w-0 text-right break-words">{name ?? '-'}</span>
    </div>
  );
};
