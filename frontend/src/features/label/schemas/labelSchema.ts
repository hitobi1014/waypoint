import { z } from 'zod';

export const LABEL_NAME_MAX_LENGTH = 30;
export const LABEL_DESCRIPTION_MAX_LENGTH = 200;

export const labelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, '라벨 이름은 필수입니다.')
    .max(
      LABEL_NAME_MAX_LENGTH,
      `라벨 이름은 ${LABEL_NAME_MAX_LENGTH}자 이하여야 합니다.`,
    ),
  description: z
    .string()
    .max(
      LABEL_DESCRIPTION_MAX_LENGTH,
      `라벨 설명은 ${LABEL_DESCRIPTION_MAX_LENGTH}자 이하여야 합니다.`,
    )
    .nullish(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, '올바른 HEX 색상을 입력해주세요 (예: #234568)'),
});

export type LabelFormValues = z.infer<typeof labelSchema>;
