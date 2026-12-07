import { z } from 'zod';
import { stringWithMaxLength } from '@/lib/zodString.ts';
import { startOfDay } from 'date-fns';
import { toApiDate } from '@/utils/dateUtils.ts';
import { ticketStatusSchema } from '@/features/ticket/constants/ticketStatus.ts';
import { ticketPrioritySchema } from '@/features/ticket/constants/ticketPriority.ts';

// 설명은 마크다운이라 기호까지 길이에 포함된다. 백엔드 DTO 검증과 같은 값을 유지한다
export const TICKET_DESCRIPTION_MAX_LENGTH = 5000;

// 티켓 생성/수정 폼 (마일스톤 필드와 무관한 기본 필드)
const ticketFormBaseSchema = z.object({
  // 필수 필드
  title: z
    .string()
    .min(1, '티켓 제목은 필수입니다.')
    .max(100, '티켓 제목은 100자 이하여야 합니다'),

  projectId: z.number({ error: '프로젝트를 선택해주세요' }),

  status: ticketStatusSchema,

  priority: ticketPrioritySchema,

  // 선택 필드
  description: stringWithMaxLength(
    TICKET_DESCRIPTION_MAX_LENGTH,
    `티켓 설명은 ${TICKET_DESCRIPTION_MAX_LENGTH}자 이하여야 합니다`,
  )
    .optional()
    .nullable(),

  milestoneId: z.number().nullish(),

  dueDate: z.date().nullish(), // 과거 날짜 검사는 createTicketFormSchema 에서

  estimatedHours: z
    .number()
    .min(0, '예상 시간은 0 이상이어야 합니다')
    .max(999, '예상 시간은 999 이하여야 합니다')
    .optional()
    .nullable(),

  labelIds: z.array(z.number()),
});

export type TicketFormValues = z.infer<typeof ticketFormBaseSchema>;

/** 마일스톤의 마감일 허용 범위 조회 함수 (스키마는 마일스톤 데이터를 직접 알지 못하므로 주입) */
type GetMilestoneRange = (
  projectId: number,
  milestoneId: number,
) => { start?: Date; end?: Date } | undefined;

/**
 * 새로 고른 마감일만 오늘 이후인지 검사한다.
 * 저장돼 있던 날짜를 그대로 두면 이미 지났어도 통과한다 (지난 티켓의 다른 항목 수정용)
 */
const createDueDateSchema = (originalDueDate: string | null) =>
  z
    .date()
    .nullish()
    .refine(
      (date) =>
        !date ||
        toApiDate(date) === originalDueDate ||
        date >= startOfDay(new Date()), // 오늘 포함 이후
      { message: '마감일은 오늘 이후 날짜만 선택 가능합니다' },
    );

export const createTicketFormSchema = (
  getMilestoneRange: GetMilestoneRange,
  originalDueDate: string | null = null, // 수정 중인 티켓의 저장된 마감일
) => {
  const schema = ticketFormBaseSchema.extend({
    dueDate: createDueDateSchema(originalDueDate),
  });

  return schema.superRefine((values, ctx) => {
    const { dueDate, projectId, milestoneId } = values;
    if (!dueDate || milestoneId == null) return;

    const range = getMilestoneRange(projectId, milestoneId);
    if (!range) return;

    // 달력은 직접 입력을 막지 못하므로 제출 시에도 마일스톤 기간을 검증
    const day = startOfDay(dueDate);
    if (
      (range.start && day < startOfDay(range.start)) ||
      (range.end && day > startOfDay(range.end))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: '마감일은 마일스톤 기간 내에서 선택해주세요',
      });
    }
  });
};
