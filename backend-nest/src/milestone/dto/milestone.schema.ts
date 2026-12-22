import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';
import { dateRangeIssue } from '../../common/validation/date-range.js';
import { clearable, maxLength } from '../../common/validation/schemas.js';
import { strictDate } from '../../common/validation/strict-date.js';
import { MILESTONE_STATUSES } from '../../db/schema/index.js';

const DESCRIPTION_MAX = ValidationLimits.DESCRIPTION_MAX_LENGTH;
const DATE_RANGE_MESSAGE = '시작일은 종료일보다 이전이거나 같아야 합니다';

const title = z
  .string({ error: '마일스톤 제목은 필수입니다' })
  .refine((value) => value.trim() !== '', { message: '마일스톤 제목은 필수입니다' })
  .refine((value) => value.length <= 100, { message: '마일스톤 제목은 100자를 초과할 수 없습니다.' });

const fields = {
  title,
  description: clearable(maxLength(DESCRIPTION_MAX, `설명은 ${DESCRIPTION_MAX}자를 초과할 수 없습니다.`)),
  startDate: clearable(strictDate),
  dueDate: clearable(strictDate),
};

export const createMilestoneSchema = z
  .object({
    projectId: z
      .number({ error: '프로젝트ID는 1 이상이어야 합니다.' })
      .refine((value) => Number.isSafeInteger(value) && value >= 1, {
        message: '프로젝트ID는 1 이상이어야 합니다.',
      }),
    ...fields,
  })
  .superRefine(dateRangeIssue(DATE_RANGE_MESSAGE));

/** 수정은 폼 전체 교체다. 소속 프로젝트(projectId)는 바꿀 수 없다 */
export const updateMilestoneSchema = z
  .object({ ...fields, status: z.enum(MILESTONE_STATUSES) })
  .superRefine(dateRangeIssue(DATE_RANGE_MESSAGE));

export type CreateMilestoneRequest = z.output<typeof createMilestoneSchema>;
export type UpdateMilestoneRequest = z.output<typeof updateMilestoneSchema>;
