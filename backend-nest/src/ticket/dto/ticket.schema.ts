import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';
import { clearable, maxLength } from '../../common/validation/schemas.js';
import { strictDate } from '../../common/validation/strict-date.js';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../db/schema/index.js';

const DESCRIPTION_MAX = ValidationLimits.DESCRIPTION_MAX_LENGTH;

const positiveId = (message: string) =>
  z.number({ error: message }).refine((value) => Number.isSafeInteger(value) && value >= 1, { message });

/** 정수부 8자리, 소수부 2자리 이내 (`NUMERIC(10,2)`) */
const fitsEstimatedHours = (value: number): boolean => {
  const text = String(Math.abs(value));
  if (text.includes('e')) return false;
  const [integer = '', fraction = ''] = text.split('.');
  return integer.length <= 8 && fraction.length <= 2;
};

const estimatedHours = clearable(
  z
    .number({ error: '예상 시간은 숫자여야 합니다' })
    .refine((value) => value >= 0, { message: '예상 시간은 0 이상이어야 합니다.' })
    .refine(fitsEstimatedHours, { message: 'numeric value out of bounds (<8 digits>.<2 digits> expected)' }),
);

const title = z
  .string({ error: '티켓 제목은 필수입니다' })
  .refine((value) => value.trim() !== '', { message: '티켓 제목은 필수입니다' })
  .refine((value) => value.length <= 100, { message: '티켓 제목은 100자를 초과할 수 없습니다.' });

/** 생성/수정 공통. 수정은 폼 전체 교체라 생략한 선택 필드는 null 로 지운다 */
const form = {
  milestoneId: clearable(positiveId('마일스톤ID는 1 이상이어야 합니다.')),
  title,
  description: clearable(maxLength(DESCRIPTION_MAX, `설명은 ${DESCRIPTION_MAX}자를 초과할 수 없습니다.`)),
  status: z.enum(TICKET_STATUSES),
  priority: z.enum(TICKET_PRIORITIES),
  dueDate: clearable(strictDate),
  estimatedHours,
  externalRef: clearable(maxLength(255, '최대 길이는 255자입니다')),
  labelIds: clearable(z.array(z.number().int())),
};

export const createTicketSchema = z.object({
  projectId: positiveId('프로젝트ID는 1 이상이어야 합니다.'),
  ...form,
  /** 지정하면 해당 티켓의 서브태스크로 생성한다 (생성 후 변경 불가) */
  parentTicketId: clearable(positiveId('부모 티켓ID는 1 이상이어야 합니다.')),
});

export const updateTicketSchema = z.object(form);

export const updateTicketStatusSchema = z.object({ status: z.enum(TICKET_STATUSES) });

/** `dueDate` 키는 반드시 있어야 한다 (null 은 마감일 삭제). 키를 빠뜨리면 400 */
export const updateDueDateSchema = z.object({
  dueDate: z.union([strictDate, z.null()], { error: 'dueDate 는 필수입니다 (삭제하려면 null)' }),
});

export type CreateTicketRequest = z.output<typeof createTicketSchema>;
export type UpdateTicketRequest = z.output<typeof updateTicketSchema>;
export type UpdateTicketStatusRequest = z.output<typeof updateTicketStatusSchema>;
export type UpdateDueDateRequest = z.output<typeof updateDueDateSchema>;
