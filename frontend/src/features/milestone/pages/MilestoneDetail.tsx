import { useParams } from 'react-router-dom';
import { useProject } from '@/features/project/api/useProjects.ts';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';

export const MilestoneDetail = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const { data: project, isLoading, isError } = useProject(projectId);

  if (isLoading) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">프로젝트를 불러오는 중...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-8">
        <p className="text-destructive">프로젝트를 찾을 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <ProjectHeader
        backLabel={project.name}
        backTo={`/projects/${projectId}`}
        title={`마일스톤 (${project.totalMilestones})`}
      />
      <main>마일스톤페이지</main>
    </div>
  );
};

export default MilestoneDetail;
