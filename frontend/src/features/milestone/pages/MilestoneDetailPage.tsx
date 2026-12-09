import { useMilestone } from '@/features/milestone/api/useMilestones.ts';
import { useMilestoneParam } from '@/features/milestone/hooks/useMilestoneParam.ts';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { MilestoneStatusBadge } from '@/features/milestone/components/MilestoneStatusBadge.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { MarkdownView } from '@/components/markdown/MarkdownView.tsx';
import { MilestoneTickets } from '@/features/milestone/components/detail-page/MilestoneTickets.tsx';
import { MilestoneProgress } from '@/features/milestone/components/detail-page/MilestoneProgress.tsx';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';

const MilestoneDetailPage = () => {
  const { projectId, milestoneId } = useMilestoneParam();
  const {
    data: milestone,
    isLoading,
    isError,
  } = useMilestone(projectId, milestoneId);

  const renderContent = () => {
    if (isLoading) {
      return <p className="text-muted-foreground">마일스톤을 불러오는 중...</p>;
    }
    if (isError) {
      return (
        <PixelState state="error" title="마일스톤을 불러오지 못했습니다." />
      );
    }
    if (milestone == null) {
      return <PixelState state="error" title="마일스톤 정보가 없습니다." />;
    }

    return (
      <div className="mt-6 grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="flex flex-col gap-6">
          <PixelPanel title="설명">
            {milestone.description ? (
              <MarkdownView>{milestone.description}</MarkdownView>
            ) : (
              <p className="text-muted-foreground">설명이 없습니다.</p>
            )}
          </PixelPanel>
          <MilestoneTickets milestone={milestone} />
        </div>
        <div className="flex flex-col gap-6">
          <MilestoneProgress milestone={milestone} />
          <PixelPanel title="기간">
            <p>기간껍데기</p>
          </PixelPanel>
          <p className="text-muted-foreground">
            마지막 수정 {formatDisplayDateTime(milestone.updatedAt, '-')}
          </p>
        </div>
      </div>
    );
  };

  const headerActionButtons = () => {
    return (
      <div className="flex">
        {milestone?.status && (
          <MilestoneStatusBadge status={milestone.status} />
        )}
      </div>
    );
  };

  return (
    <div className="p-8">
      <ProjectHeader
        backLabel={'마일스톤 목록'}
        backTo={`/projects/${projectId}/milestones`}
        title={milestone?.title ?? '테스트'}
        actions={headerActionButtons()}
      />
      <main className="@container">{renderContent()}</main>
    </div>
  );
};

export default MilestoneDetailPage;
