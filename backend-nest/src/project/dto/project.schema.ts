import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';
import { dateRangeIssue } from '../../common/validation/date-range.js';
import { clearable, maxLength } from '../../common/validation/schemas.js';
import { strictDate } from '../../common/validation/strict-date.js';
import { PROJECT_STATUSES } from '../../db/schema/index.js';

const DESCRIPTION_MAX = ValidationLimits.DESCRIPTION_MAX_LENGTH;
const DATE_RANGE_MESSAGE = '시작일은 종료일보다 이전이어야 합니다';

/**
 * 프로젝트 생성/수정 본문. 길이는 UTF-16 기준이고, 이름은 앞뒤 공백을 자르지 않고 그대로 저장한다 (기존 서버와 같다).
 * 기존 서버와 같이 생성은 이름이 공백뿐이면 거부하지만 수정은 1자 이상이면 통과한다.
 * 수정(PATCH)은 폼 전체 교체라 생략한 선택 필드는 null 로 지운다. 키는 티켓 번호에 쓰이므로 수정할 수 없다 (보내도 무시한다).
 */
export const createProjectSchema = z
  .object({
    /** 소문자로 보내도 대문자로 저장한다 */
    key: z
      .string({ error: '프로젝트 키는 필수입니다' })
      .trim()
      .regex(/^[A-Za-z]{3}$/, { error: '프로젝트 키는 영문 3글자여야 합니다' })
      .transform((value) => value.toUpperCase()),
    name: z
      .string({ error: '프로젝트 이름은 필수입니다' })
      .refine((value) => value.trim() !== '', { message: '프로젝트 이름은 필수입니다' })
      .refine((value) => value.length <= 255, { message: '프로젝트 이름은 255자를 초과할 수 없습니다.' }),
    startDate: clearable(strictDate),
    dueDate: clearable(strictDate),
    description: clearable(maxLength(DESCRIPTION_MAX, `설명은 ${DESCRIPTION_MAX}자를 초과할 수 없습니다.`)),
    status: z.enum(PROJECT_STATUSES).nullish(),
    repoUrl: clearable(maxLength(500, 'Repository URL은 500자를 초과할 수 없습니다.')),
    repoOwner: clearable(maxLength(255, 'Repository Owner는 255자를 초과할 수 없습니다.')),
    repoName: clearable(maxLength(255, 'Repository Name은 255자를 초과할 수 없습니다.')),
  })
  .superRefine(dateRangeIssue(DATE_RANGE_MESSAGE))
  .transform((value) => ({ ...value, status: value.status ?? PROJECT_STATUSES[0] }));

export const updateProjectSchema = z
  .object({
    name: z
      .string({ error: '프로젝트 이름은 1자 이상 255자 이하여야 합니다' })
      .refine((value) => value.length >= 1 && value.length <= 255, {
        message: '프로젝트 이름은 1자 이상 255자 이하여야 합니다',
      }),
    startDate: clearable(strictDate),
    dueDate: clearable(strictDate),
    description: clearable(maxLength(DESCRIPTION_MAX, `설명은 ${DESCRIPTION_MAX}자 이하여야 합니다`)),
    status: z.enum(PROJECT_STATUSES),
    repoUrl: clearable(maxLength(500, 'Repository URL은 500자 이하여야 합니다')),
    repoOwner: clearable(maxLength(255, 'Repository Owner는 255자 이하여야 합니다')),
    repoName: clearable(maxLength(255, 'Repository Name은 255자 이하여야 합니다')),
  })
  .superRefine(dateRangeIssue(DATE_RANGE_MESSAGE));

export type CreateProjectRequest = z.output<typeof createProjectSchema>;
export type UpdateProjectRequest = z.output<typeof updateProjectSchema>;
