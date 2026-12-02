import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select.tsx';
import { useProject } from '@/features/project/api/useProjects.ts';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { useMilestones } from '@/features/milestone/api/useMilestones.ts';
import { MilestonePanel } from '@/features/milestone/components/MilestonePanel.tsx';
import { DeleteMilestoneDialog } from '@/features/milestone/components/DeleteMilestoneDialog.tsx';
import { DoneConfirmDialog } from '@/features/milestone/components/DoneConfirmDialog.tsx';
import { useMilestoneActions } from '@/features/milestone/hooks/useMilestoneActions.ts';
import { MilestoneCard } from '@/features/milestone/components/MilestoneCard.tsx';
import {
  MILESTONE_SORT_OPTIONS,
  sortMilestones,
  type MilestoneSortKey,
  type SortDirection,
} from '@/features/milestone/constants/milestoneSort.ts';

const MilestoneDetail = () => {
  const projectId = Number(useParams<{ projectId: string }>().projectId);
  const { data: project, isLoading, isError } = useProject(projectId);
  const {
    data: milestones,
    isLoading: isMilestonesLoading,
    isError: isMilestonesError,
  } = useMilestones(projectId);

  const [sortKey, setSortKey] = useState<MilestoneSortKey>('status');
  const [direction, setDirection] = useState<SortDirection>('asc');
  const actions = useMilestoneActions();

  const sortedMilestones = useMemo(
    () => sortMilestones(milestones ?? [], sortKey, direction),
    [milestones, sortKey, direction],
  );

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

  const renderContent = () => {
    if (isMilestonesLoading) {
      return <p className="text-muted-foreground">마일스톤을 불러오는 중...</p>;
    }
    if (isMilestonesError) {
      return (
        <p className="text-destructive">마일스톤을 불러오지 못했습니다.</p>
      );
    }
    if (sortedMilestones.length === 0) {
      return (
        <div className="text-muted-foreground flex min-h-64 items-center justify-center rounded-lg border-2 border-dashed">
          아직 마일스톤이 없습니다
        </div>
      );
    }
    return (
      <div className="grid gap-3">
        {sortedMilestones.map((milestone) => (
          <MilestoneCard
            key={milestone.id}
            milestone={milestone}
            onEdit={actions.startEdit}
            onDelete={actions.startDelete}
            onStatusChange={actions.requestStatusChange}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="p-8">
      <ProjectHeader
        backLabel={project.name}
        backTo={`/projects/${projectId}`}
        title={`마일스톤 (${milestones?.length ?? project.statistics.totalMilestones})`}
        actions={
          <>
            <div className="flex items-center gap-1">
              <Select
                value={sortKey}
                onValueChange={(value) => setSortKey(value as MilestoneSortKey)}
              >
                <SelectTrigger>
                  <ArrowUpDown className="size-4" />
                  <SelectValue>
                    정렬{' '}
                    {
                      MILESTONE_SORT_OPTIONS.find((o) => o.value === sortKey)
                        ?.label
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {MILESTONE_SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="icon"
                aria-label={direction === 'asc' ? '오름차순' : '내림차순'}
                onClick={() =>
                  setDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                }
              >
                {direction === 'asc' ? <ArrowUp /> : <ArrowDown />}
              </Button>
            </div>
            <MilestonePanel
              mode="create"
              projectId={projectId}
              projectStartDate={project.startDate}
              projectDueDate={project.dueDate}
              trigger={
                <Button>
                  <Plus />
                  마일스톤 생성
                </Button>
              }
            />
          </>
        }
      />
      <main className="mt-6">{renderContent()}</main>
      {actions.editing && (
        <MilestonePanel
          key={actions.editing.id}
          mode="edit"
          projectId={projectId}
          projectStartDate={project.startDate}
          projectDueDate={project.dueDate}
          initialData={actions.editing}
          open
          onOpenChange={(open) => {
            if (!open) actions.closeEdit();
          }}
        />
      )}
      <DeleteMilestoneDialog
        milestone={actions.deleting}
        isDeleting={actions.isDeleting}
        onConfirm={actions.confirmDelete}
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

export default MilestoneDetail;
