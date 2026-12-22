import { z } from 'zod';
import { clearable, maxLength } from '../../common/validation/schemas.js';

/** 라벨 생성/수정 본문 (수정은 폼 전체 교체라 둘이 같다) */
export const labelSchema = z.object({
  name: z
    .string({ error: '라벨 이름은 필수입니다' })
    .refine((value) => value.trim() !== '', { message: '라벨 이름은 필수입니다' })
    .refine((value) => value.length <= 100, { message: '라벨 이름은 100자를 초과할 수 없습니다.' }),
  color: z
    .string({ error: '라벨 색상은 필수입니다' })
    .refine((value) => value.trim() !== '', { message: '라벨 색상은 필수입니다' })
    .refine((value) => /^#[0-9a-fA-F]{6}$/.test(value), { message: '색상은 #RRGGBB 형식이어야 합니다.' }),
  description: clearable(maxLength(255, '설명은 255자를 초과할 수 없습니다.')),
});

export type LabelRequest = z.output<typeof labelSchema>;
