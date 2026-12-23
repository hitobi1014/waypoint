import { z } from 'zod';
import { ValidationLimits } from '../../common/constant/validation-limits.js';
import { clearable } from '../../common/validation/schemas.js';
import { ITEM_CODES } from '../achievement.js';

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

/** 전체 교체. 생략과 null 은 해제다 */
export const updateEquipmentSchema = z.object({
  titleCode: clearable(z.string()),
  head: clearable(z.enum(ITEM_CODES)),
  face: clearable(z.enum(ITEM_CODES)),
  hand: clearable(z.enum(ITEM_CODES)),
});

export const ackAchievementsSchema = z.object({ codes: z.array(z.string()) });

export const ackQuestsSchema = z.object({ ids: z.array(z.number().int()) });

export type AckLevelUpRequest = z.output<typeof ackLevelUpSchema>;
/** 보낸 항목만 들어 있다 (생략과 null 은 키가 없는 것과 같다) */
export type UpdatePlayerSettingsRequest = Partial<z.output<typeof updatePlayerSettingsSchema>>;
export type UpdateEquipmentRequest = z.output<typeof updateEquipmentSchema>;
export type AckAchievementsRequest = z.output<typeof ackAchievementsSchema>;
export type AckQuestsRequest = z.output<typeof ackQuestsSchema>;
