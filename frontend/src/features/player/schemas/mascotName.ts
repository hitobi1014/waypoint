import { z } from 'zod';

export const MASCOT_NAME_MAX_LENGTH = 20;

// 서버처럼 앞뒤 공백을 없앤 값으로, UTF-16 단위(length)로 검사한다
export const mascotNameSchema = z.object({
  mascotName: z
    .string()
    .trim()
    .refine((v) => v !== '', '이름을 입력해주세요')
    .refine(
      (v) => v.length <= MASCOT_NAME_MAX_LENGTH,
      `이름은 ${MASCOT_NAME_MAX_LENGTH}자까지입니다`,
    ),
});

export type MascotNameFormValues = z.infer<typeof mascotNameSchema>;
