import { z } from 'zod';
import { ticketStatusSchema } from '@/features/ticket/constants/ticketStatus.ts';
import { ticketPrioritySchema } from '@/features/ticket/constants/ticketPriority.ts';

// 티켓 생성/수정 폼
export const ticketFormSchema = z.object({
  // 필수 필드
  title: z
    .string()
    .min(1, '티켓 제목은 필수입니다.')
    .max(100, '티켓 제목은 100자 이하여야 합니다'),

  // TODO 프로젝트 정보는 ID만 있으면 될까?, 아니면 Project 타입 자체를?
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

export type TicketFormValues = z.infer<typeof ticketFormSchema>;
