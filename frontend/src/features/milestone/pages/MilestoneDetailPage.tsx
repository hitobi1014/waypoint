import { useMilestone } from '@/features/milestone/api/useMilestones.ts';
import { useMilestoneParam } from '@/features/milestone/hooks/useMilestoneParam.ts';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { MilestoneStatusBadge } from '@/features/milestone/components/MilestoneStatusBadge.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { MarkdownView } from '@/components/markdown/MarkdownView.tsx';
import { MilestoneTickets } from '@/features/milestone/components/detail-page/MilestoneTickets.tsx';
import { BossBanner } from '@/features/milestone/components/detail-page/BossBanner.tsx';
import { MilestoneProgress } from '@/features/milestone/components/detail-page/MilestoneProgress.tsx';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';
import { MilestonePeriod } from '@/features/milestone/components/detail-page/MilestonePeriod.tsx';
import { DeleteMilestoneDialog } from '@/features/milestone/components/DeleteMilestoneDialog.tsx';
import { DoneConfirmDialog } from '@/features/milestone/components/DoneConfirmDialog.tsx';
import { useMilestoneActions } from '@/features/milestone/hooks/useMilestoneActions.ts';
import {
  DeleteIconButton,
  EditLinkButton,
} from '@/components/DetailActionButtons.tsx';
import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';
import { useNavigate } from 'react-router-dom';
import { MilestoneDocuments } from '@/features/document/components/MilestoneDocuments.tsx';

const MilestoneDetailPage = () => {
  const navigate = useNavigate();
  const { projectId, milestoneId } = useMilestoneParam();
  const {
    data: milestone,
    isLoading,
    isError,
  } = useMilestone(projectId, milestoneId);
  const actions = useMilestoneActions();

  const handleChangeStatus = (status: MilestoneStatus) => {
    if (!milestone) return;
    actions.requestStatusChange(milestone, status);
  };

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
      <div className="flex flex-col gap-6">
        <BossBanner milestone={milestone} />
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_350px]">
          <div className="flex flex-col gap-6">
            <PixelPanel title="설명">
              {milestone.description ? (
                <MarkdownView>{milestone.description}</MarkdownView>
              ) : (
                <p className="text-muted-foreground">설명이 없습니다.</p>
              )}
            </PixelPanel>
            <MilestoneTickets milestone={milestone} />
            <MilestoneDocuments
              projectId={milestone.projectId}
              milestoneId={milestone.id}
            />
          </div>
          <div className="flex flex-col gap-6">
            <MilestoneProgress milestone={milestone} />
            <MilestonePeriod
              startDate={milestone.startDate}
              dueDate={milestone.dueDate}
              isDone={milestone.status === 'DONE'}
            />
            <p className="text-muted-foreground">
              마지막 수정 {formatDisplayDateTime(milestone.updatedAt, '-')}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 md:p-8">
      <ProjectHeader
        backLabel={'마일스톤 목록'}
        backTo={`/projects/${projectId}/milestones`}
        title={milestone?.title ?? '마일스톤'}
        mobileActionsOnTop
        titleAddon={
          milestone?.status && (
            <MilestoneStatusBadge
              status={milestone.status}
              onChange={handleChangeStatus}
            />
          )
        }
        actions={
          <>
            <EditLinkButton
              to={`/projects/${projectId}/milestones/${milestoneId}/edit`}
            />
            <DeleteIconButton
              aria-label="마일스톤 삭제"
              disabled={!milestone}
              onClick={() => milestone && actions.startDelete(milestone)}
            />
          </>
        }
      />
      <main className="@container mt-6">{renderContent()}</main>
      <DeleteMilestoneDialog
        milestone={actions.deleting}
        isDeleting={actions.isDeleting}
        onConfirm={async () => {
          if (await actions.confirmDelete()) {
            navigate(`/projects/${projectId}/milestones`, { replace: true });
          }
        }}
        onClose={actions.closeDelete}
      />
      <DoneConfirmDialog
        milestone={actions.pendingDone}
        onConfirm={actions.confirmDone}
        onClose={actions.closeDone}
      />
    </div>
  );
};

export default MilestoneDetailPage;
