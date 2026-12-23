import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';

const MASCOT_MAX = ValidationLimits.MASCOT_NAME_MAX_LENGTH;
const MASCOT_MESSAGE = `마스코트 이름은 1~${MASCOT_MAX}자여야 합니다`;

export const ackLevelUpSchema = z.object({
  level: z
    .number({ error: '레벨은 1 이상이어야 합니다' })
    .int({ error: '레벨은 1 이상이어야 합니다' })
    .min(1, { error: '레벨은 1 이상이어야 합니다' }),
});

/**
 * 보낸 항목만 바꾼다 (생략과 null 은 유지).
 * 앞뒤 공백을 제거한 값으로 길이(UTF-16)를 검증한다.
 */
export const updatePlayerSettingsSchema = z.object({
  mascotName: z
    .string()
    .nullish()
    .transform((value) => value?.trim())
    .pipe(
      z
        .string()
        .refine((value) => value.length >= 1 && value.length <= MASCOT_MAX, { message: MASCOT_MESSAGE })
        .optional(),
    ),
  effectsEnabled: z
    .boolean()
    .nullish()
    .transform((value) => value ?? undefined),
});

export type AckLevelUpRequest = z.output<typeof ackLevelUpSchema>;
/** 보낸 항목만 들어 있다 (생략과 null 은 키가 없는 것과 같다) */
export type UpdatePlayerSettingsRequest = Partial<z.output<typeof updatePlayerSettingsSchema>>;
