import type { Milestone } from '@/features/milestone/types.ts';
import type { MilestoneStatus } from '@/features/milestone/constants/milestoneStatus.ts';

export type MilestoneSortKey = 'status' | 'dueDate' | 'title';
export type SortDirection = 'asc' | 'desc';

export const MILESTONE_SORT_OPTIONS: {
  value: MilestoneSortKey;
  label: string;
}[] = [
  { value: 'status', label: '상태순' },
  { value: 'dueDate', label: '마감순' },
  { value: 'title', label: '가나다순' },
];

export const MILESTONE_STATUS_ORDER: MilestoneStatus[] = [
  'IN_PROGRESS',
  'PLANNED',
  'DONE',
];

// dueDate가 없으면 정렬 방향과 관계없이 항상 맨 뒤
const compareDueDate = (a: Milestone, b: Milestone, sign: number) => {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate.localeCompare(b.dueDate) * sign;
};

/**
 * 마일스톤 목록을 정렬 기준과 방향에 따라 정렬한다. (원본 배열은 변경하지 않음)
 * - status: MILESTONE_STATUS_ORDER 순서(IN_PROGRESS → PLANNED → DONE), 같은 상태 안에서는 마감일 오름차순
 * - dueDate: 마감일 순. dueDate가 null이면 방향과 관계없이 항상 맨 뒤
 * - title: 가나다순 (localeCompare 'ko')
 * @param milestones - 정렬할 마일스톤 목록
 * @param key - 정렬 기준
 * @param direction - 정렬 방향 ('asc' | 'desc')
 * @returns 정렬된 새 배열
 * @example
 * sortMilestones(milestones, 'dueDate', 'asc') // 마감 임박 순, 마감일 없는 항목은 맨 뒤
 */
export const sortMilestones = (
  milestones: Milestone[],
  key: MilestoneSortKey,
  direction: SortDirection,
): Milestone[] => {
  const sign = direction === 'asc' ? 1 : -1;

  return [...milestones].sort((a, b) => {
    switch (key) {
      case 'status': {
        const diff =
          MILESTONE_STATUS_ORDER.indexOf(a.status) -
          MILESTONE_STATUS_ORDER.indexOf(b.status);
        return diff !== 0 ? diff * sign : compareDueDate(a, b, 1);
      }
      case 'dueDate':
        return compareDueDate(a, b, sign);
      case 'title':
        return a.title.localeCompare(b.title, 'ko') * sign;
    }
  });
};
