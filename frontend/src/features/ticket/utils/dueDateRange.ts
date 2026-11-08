import { isValid, max as maxDate, parseISO, startOfDay } from 'date-fns';
import type { Milestone } from '@/features/milestone/types.ts';

export interface DueDateRange {
  minDate: Date;
  maxDate?: Date;
}

const parse = (value: string | null | undefined) => {
  if (!value) return undefined;
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
};

/** 마일스톤 기간 (yyyy-MM-dd → Date). 값이 없는 쪽은 undefined */
export const getMilestonePeriod = (
  milestone?: Pick<Milestone, 'startDate' | 'dueDate'> | null,
) => ({ start: parse(milestone?.startDate), end: parse(milestone?.dueDate) });

/**
 * 티켓 마감일 선택 가능 범위.
 * - 하한: 오늘 이후 (마일스톤 시작일이 더 늦으면 시작일)
 * - 상한: 마일스톤 종료일 (마일스톤이 없거나 종료일이 없으면 제한 없음)
 */
export const getDueDateRange = (
  milestone?: Pick<Milestone, 'startDate' | 'dueDate'> | null,
): DueDateRange => {
  const today = startOfDay(new Date());
  const { start, end } = getMilestonePeriod(milestone);

  return {
    minDate: start ? maxDate([today, start]) : today,
    maxDate: end,
  };
};
