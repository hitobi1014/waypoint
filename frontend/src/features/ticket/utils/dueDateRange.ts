import {
  addDays,
  isValid,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfDay,
} from 'date-fns';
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

const DEFAULT_DUE_DAYS = 2;

/**
 * 새 티켓에 미리 채울 마감일: 오늘 + 2일.
 * - 마일스톤 기간을 벗어나면 기간 안의 가장 가까운 날
 * - 서브태스크는 부모 마감일을 넘지 않는다 (백엔드가 거절한다)
 * - 고를 수 있는 날이 없으면 (마일스톤이나 부모 마감일이 이미 지남) null
 */
export const getDefaultDueDate = (
  milestone?: Pick<Milestone, 'startDate' | 'dueDate'> | null,
  parentDueDate?: string | null,
): Date | null => {
  const range = getDueDateRange(milestone);
  const limits = [range.maxDate, parse(parentDueDate)].filter(
    (date) => date !== undefined,
  );
  const preferred = maxDate([
    addDays(startOfDay(new Date()), DEFAULT_DUE_DAYS),
    range.minDate,
  ]);
  const dueDate = minDate([preferred, ...limits]);

  return dueDate < range.minDate ? null : dueDate;
};
