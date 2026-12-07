import { z } from 'zod';

/**
 * 길이를 UTF-16 단위(`string.length`)로 제한하는 문자열 스키마.
 * zod 의 `.max()` 는 코드 포인트(이모지 1개 = 1)로 세지만 백엔드는 `length`(이모지 1개 = 2)로
 * 세기 때문에, 서버와 같은 기준이 필요한 필드에는 이것을 쓴다.
 */
export const stringWithMaxLength = (max: number, message: string) =>
  z.string().refine((value) => value.length <= max, message);
