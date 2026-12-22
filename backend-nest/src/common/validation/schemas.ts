import { z } from 'zod';

/**
 * PATCH 는 폼 전체 교체 방식이다. 생략한 필드와 `null` 은 모두 값을 지운다.
 * 선택 필드는 이 헬퍼로 감싸서 "생략 → null" 로 정규화한다.
 *
 *   dueDate: clearable(strictDate)   // 입력: string | null | undefined, 출력: string | null
 */
export function clearable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

/**
 * 문자열 길이를 UTF-16 코드 유닛 기준으로 검증한다 (JavaScript `string.length`, 프론트와 같은 기준).
 *
 * Zod 의 `.min()/.max()` 는 유니코드 코드포인트 기준이라 이모지를 1글자로 세므로,
 * 기존 서버(`@Size`)와 같은 결과가 필요한 길이 제한에는 이 헬퍼를 쓴다.
 *
 *   title: z.string().trim().check(utf16Length({ min: 1, max: 200 }))
 */
export function utf16Length({ min = 0, max = Number.POSITIVE_INFINITY }: { min?: number; max?: number }) {
  const message =
    max === Number.POSITIVE_INFINITY ? `${min}자 이상이어야 합니다` : `${min}자 이상 ${max}자 이하여야 합니다`;
  return z.refine<string>((value) => value.length >= min && value.length <= max, { message });
}

/** UTF-16 기준 최대 길이를 넘으면 지정한 메시지로 거부하는 문자열 (기존 서버의 `@Size(max, message)` 대응) */
export const maxLength = (max: number, message: string) =>
  z.string().refine((value) => value.length <= max, { message });
