import { z } from 'zod';
import { startOfDay } from 'date-fns';
import { ticketStatusSchema } from '@/features/ticket/constants/ticketStatus.ts';
import { ticketPrioritySchema } from '@/features/ticket/constants/ticketPriority.ts';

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
  description: z
    .string()
    .max(2000, '티켓 설명은 2000자 이하여야 합니다')
    .optional()
    .nullable(),

  milestoneId: z.number().nullish(),

  dueDate: z
    .date()
    .optional()
    .nullable()
    .refine(
      (date) => {
        if (!date) return true; // undefined / null 허용 => optional
        const today = new Date();
        today.setHours(0, 0, 0, 0); // 오늘 00:00:00으로 설정
        return date >= today; // 오늘 포함 이후만 허용
      },
      {
        message: '마감일은 오늘 이후 날짜만 선택 가능합니다',
      },
    ),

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

export const createTicketFormSchema = (getMilestoneRange: GetMilestoneRange) =>
  ticketFormBaseSchema.superRefine((values, ctx) => {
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
