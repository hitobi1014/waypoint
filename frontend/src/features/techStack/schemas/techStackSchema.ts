import { z } from 'zod';
import { TECH_CATEGORIES } from '@/features/techStack/constants/techCategory.ts';

export const TECH_NAME_MAX_LENGTH = 100;
export const TECH_VERSION_MAX_LENGTH = 50;
export const TECH_DESCRIPTION_MAX_LENGTH = 200;

// 서버처럼 앞뒤 공백을 없앤 값으로, UTF-16 단위(length)로 검사한다
const trimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v.length <= max, `${label}은(는) ${max}자까지입니다`);

export const techStackSchema = z.object({
  category: z.enum(TECH_CATEGORIES, { message: '분류를 선택해주세요' }),
  name: trimmed(TECH_NAME_MAX_LENGTH, '이름').refine(
    (v) => v !== '',
    '이름을 입력해주세요',
  ),
  version: trimmed(TECH_VERSION_MAX_LENGTH, '버전'),
  description: trimmed(TECH_DESCRIPTION_MAX_LENGTH, '메모'),
});

export type TechStackFormValues = z.infer<typeof techStackSchema>;
