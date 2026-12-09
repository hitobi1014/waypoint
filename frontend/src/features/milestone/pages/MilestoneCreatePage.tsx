import { PixelState } from '@/components/pixel/PixelState.tsx';
import { MilestoneForm } from '@/features/milestone/components/MilestoneForm.tsx';
import { useMilestoneParam } from '@/features/milestone/hooks/useMilestoneParam.ts';
import { useProject } from '@/features/project/api/useProjects.ts';

const MilestoneCreatePage = () => {
  const { projectId } = useMilestoneParam();
  const { data: project, isLoading, isError } = useProject(projectId);

  if (projectId == null) {
    return <PixelState state="error" title="잘못된 주소입니다." />;
  }
  // 프로젝트 기간으로 날짜를 검증하므로 불러온 뒤에 폼을 띄운다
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

  return (
    <MilestoneForm
      mode="create"
      projectId={projectId}
      projectStartDate={project.startDate}
      projectDueDate={project.dueDate}
    />
  );
};

export default MilestoneCreatePage;
