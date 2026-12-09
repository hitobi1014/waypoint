import { PixelState } from '@/components/pixel/PixelState.tsx';
import { useMilestone } from '@/features/milestone/api/useMilestones.ts';
import { MilestoneForm } from '@/features/milestone/components/MilestoneForm.tsx';
import { useMilestoneParam } from '@/features/milestone/hooks/useMilestoneParam.ts';
import { useProject } from '@/features/project/api/useProjects.ts';

const MilestoneEditPage = () => {
  const { projectId, milestoneId } = useMilestoneParam();
  const project = useProject(projectId);
  const milestone = useMilestone(projectId, milestoneId);

  if (projectId == null || milestoneId == null) {
    return <PixelState state="error" title="잘못된 주소입니다." />;
  }
  // 폼은 defaultValues 를 처음 한 번만 읽으므로 데이터가 모두 온 뒤에 띄운다
  if (project.isLoading || milestone.isLoading) {
    return <p className="text-muted-foreground p-4 md:p-8">불러오는 중...</p>;
  }
  if (project.isError || !project.data) {
    return <PixelState state="error" title="프로젝트를 찾을 수 없습니다." />;
  }
  if (milestone.isError || !milestone.data) {
    return <PixelState state="error" title="마일스톤을 찾을 수 없습니다." />;
  }

  return (
    <MilestoneForm
      key={milestone.data.id}
      mode="edit"
      projectId={projectId}
      initialData={milestone.data}
      projectStartDate={project.data.startDate}
      projectDueDate={project.data.dueDate}
    />
  );
};

export default MilestoneEditPage;
