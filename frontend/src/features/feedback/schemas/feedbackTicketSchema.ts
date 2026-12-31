import { z } from 'zod';

export const FEEDBACK_TICKET_TITLE_MAX_LENGTH = 100;

export const feedbackTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .refine((v) => v !== '', '제목을 입력해주세요')
    .refine(
      (v) => v.length <= FEEDBACK_TICKET_TITLE_MAX_LENGTH,
      `제목은 ${FEEDBACK_TICKET_TITLE_MAX_LENGTH}자까지입니다`,
    ),
});

export type FeedbackTicketFormValues = z.infer<typeof feedbackTicketSchema>;
