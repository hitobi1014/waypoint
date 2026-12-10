import { z } from 'zod';
import { stringWithMaxLength } from '@/lib/zodString.ts';

export const DOCUMENT_TITLE_MAX_LENGTH = 200;
export const DOCUMENT_CONTENT_MAX_LENGTH = 100_000;

export const documentSchema = z.object({
  title: stringWithMaxLength(
    DOCUMENT_TITLE_MAX_LENGTH,
    `제목은 ${DOCUMENT_TITLE_MAX_LENGTH}자까지 입력할 수 있습니다`,
  ).refine((value) => value.trim() !== '', '제목을 입력해주세요'),
  // 본문은 가공하지 않고 그대로 저장한다
  content: stringWithMaxLength(
    DOCUMENT_CONTENT_MAX_LENGTH,
    `본문은 ${DOCUMENT_CONTENT_MAX_LENGTH.toLocaleString()}자까지 입력할 수 있습니다`,
  ),
  milestoneId: z.number().nullable(),
  labelIds: z.array(z.number()),
});

export type DocumentFormValues = z.infer<typeof documentSchema>;
