import { z } from 'zod';
import { ValidationLimits, ValidationMessages } from '../../common/constant/validation-limits.js';
import { clearable } from '../../common/validation/schemas.js';

const TITLE_MAX = ValidationLimits.DOCUMENT_TITLE_MAX_LENGTH;
const CONTENT_MAX = ValidationLimits.DOCUMENT_CONTENT_MAX_LENGTH;

const title = z
  .string({ error: '제목은 필수입니다.' })
  .refine((value) => value.trim() !== '', { message: '제목은 필수입니다.' })
  .refine((value) => value.length <= TITLE_MAX, { message: `제목은 ${TITLE_MAX}자를 초과할 수 없습니다.` });

const content = z
  .string({ error: '본문은 필수입니다.' })
  .refine((value) => value.length <= CONTENT_MAX, { message: `본문은 ${CONTENT_MAX}자를 초과할 수 없습니다.` });

/** 길이는 UTF-16 기준이다 (프론트의 `string.length` 와 같다) */
const shared = {
  title,
  content,
  milestoneId: clearable(z.number().int()),
  labelIds: clearable(z.array(z.number().int())),
};

export const createDocumentSchema = z.object({
  projectId: z
    .number({ error: ValidationMessages.PROJECT_ID_POSITIVE })
    .refine((value) => Number.isSafeInteger(value) && value >= 1, { message: ValidationMessages.PROJECT_ID_POSITIVE }),
  ...shared,
});

/**
 * 폼 전체 교체: milestoneId, labelIds 가 null 이거나 없으면 연결을 해제한다.
 * `version` 은 편집을 시작할 때 읽은 값이다. 누락을 0 으로 오해하지 않도록 필수다.
 */
export const updateDocumentSchema = z.object({
  ...shared,
  version: z.number({ error: 'version은 필수입니다.' }).int({ error: 'version은 필수입니다.' }),
});

export type CreateDocumentRequest = z.output<typeof createDocumentSchema>;
export type UpdateDocumentRequest = z.output<typeof updateDocumentSchema>;
