import { useMilestones } from '@/features/milestone/api/useMilestones.ts';
import {
  getDueDateRange,
  type DueDateRange,
} from '@/features/ticket/utils/dueDateRange.ts';

/** 선택된 마일스톤 기준 마감일 선택 범위 (useMilestones 캐시 재사용) */
export const useDueDateRange = (
  projectId?: number,
  milestoneId?: number | null,
): DueDateRange => {
  const { data: milestones = [] } = useMilestones(projectId);
  return getDueDateRange(milestones.find((m) => m.id === milestoneId));
};
