import { useState } from 'react';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDeleteMilestone,
  useUpdateMilestone,
} from '@/features/milestone/api/useMilestones.ts';
import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';
import type { Milestone } from '@/features/milestone/types.ts';

// 카드에서 일어나는 수정/상태변경/삭제 흐름과 관련 다이얼로그 상태를 관리
export const useMilestoneActions = () => {
  const updateMilestone = useUpdateMilestone();
  const deleteMilestone = useDeleteMilestone();

  const [editing, setEditing] = useState<Milestone | null>(null);
  const [deleting, setDeleting] = useState<Milestone | null>(null);
  const [pendingDone, setPendingDone] = useState<Milestone | null>(null);

  const changeStatus = async (
    milestone: Milestone,
    status: MilestoneStatus,
  ) => {
    try {
      await updateMilestone.mutateAsync({
        id: milestone.id,
        data: {
          projectId: milestone.projectId,
          title: milestone.title,
          description: milestone.description,
          startDate: milestone.startDate,
          dueDate: milestone.dueDate,
          status,
        },
      });
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '상태 변경에 실패했습니다',
        priority: 'high',
      });
    }
  };

  const requestStatusChange = (
    milestone: Milestone,
    status: MilestoneStatus,
  ) => {
    const hasIncompleteTickets =
      milestone.completedTicketCount < milestone.ticketCount;
    if (status === 'DONE' && hasIncompleteTickets) {
      setPendingDone(milestone);
      return;
    }
    void changeStatus(milestone, status);
  };

  const confirmDone = () => {
    if (pendingDone) void changeStatus(pendingDone, 'DONE');
    setPendingDone(null);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMilestone.mutateAsync({
        id: deleting.id,
        projectId: deleting.projectId,
      });
      toast.add({ description: '마일스톤이 삭제되었습니다' });
      setDeleting(null);
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '삭제에 실패했습니다',
        priority: 'high',
      });
    }
  };

  return {
    editing,
    deleting,
    pendingDone,
    isDeleting: deleteMilestone.isPending,
    startEdit: setEditing,
    closeEdit: () => setEditing(null),
    startDelete: setDeleting,
    closeDelete: () => setDeleting(null),
    closeDone: () => setPendingDone(null),
    requestStatusChange,
    confirmDelete,
    confirmDone,
  };
};
