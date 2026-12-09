import { PixelState } from '@/components/pixel/PixelState.tsx';
import { useProject } from '@/features/project/api/useProjects.ts';
import { ProjectForm } from '@/features/project/components/form/ProjectForm.tsx';
import { useParams } from 'react-router-dom';
import { parseId } from '@/utils/parseId.ts';

const ProjectEditPage = () => {
  const projectId = parseId(useParams().projectId);
  const { data: project, isLoading, isError } = useProject(projectId);

  if (projectId == null) {
    return <PixelState state="error" title="잘못된 주소입니다." />;
  }
  // 폼은 defaultValues 를 처음 한 번만 읽으므로 데이터가 온 뒤에 띄운다
  if (isLoading) {
    return (
      <p className="text-muted-foreground p-4 md:p-8">
        프로젝트를 불러오는 중...
      </p>
    );
  }
  if (isError || !project) {
    return <PixelState state="error" title="프로젝트를 찾을 수 없습니다." />;
  }

  return <ProjectForm key={project.id} mode="edit" initialData={project} />;
};

export default ProjectEditPage;
