import { z } from 'zod';
import { ValidationLimits, ValidationMessages } from '../../common/constant/validation-limits.js';
import { TECH_CATEGORIES } from '../../db/schema/index.js';

const NAME_MAX = ValidationLimits.TECH_STACK_NAME_MAX_LENGTH;
const VERSION_MAX = ValidationLimits.TECH_STACK_VERSION_MAX_LENGTH;
const DESCRIPTION_MAX = ValidationLimits.TECH_STACK_DESCRIPTION_MAX_LENGTH;

/** 앞뒤 공백을 제거한다. 검증은 제거한 값에 적용된다 (길이는 UTF-16 기준) */
const name = z
  .string({ error: '이름은 필수입니다.' })
  .transform((value) => value.trim())
  .pipe(
    z
      .string()
      .refine((value) => value !== '', { message: '이름은 필수입니다.' })
      .refine((value) => value.length <= NAME_MAX, { message: `이름은 ${NAME_MAX}자를 초과할 수 없습니다.` }),
  );

/** 앞뒤 공백을 제거하고, 빈 문자열이거나 생략하면 null 로 저장한다 */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .nullish()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed === undefined || trimmed === '' ? null : trimmed;
    })
    .pipe(
      z
        .string()
        .refine((value) => value.length <= max, { message: `${label}은 ${max}자를 초과할 수 없습니다.` })
        .nullable(),
    );

const fields = {
  category: z.enum(TECH_CATEGORIES),
  name,
  version: optionalText(VERSION_MAX, '버전'),
  description: optionalText(DESCRIPTION_MAX, '설명'),
};

export const createTechStackSchema = z.object({
  projectId: z
    .number({ error: ValidationMessages.PROJECT_ID_POSITIVE })
    .refine((value) => Number.isSafeInteger(value) && value >= 1, { message: ValidationMessages.PROJECT_ID_POSITIVE }),
  ...fields,
});

/** 폼 전체 교체. 소속 프로젝트는 바꿀 수 없다 */
export const updateTechStackSchema = z.object(fields);

export type CreateTechStackRequest = z.output<typeof createTechStackSchema>;
export type UpdateTechStackRequest = z.output<typeof updateTechStackSchema>;
