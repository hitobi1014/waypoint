import { z } from 'zod';
import { utf16Length } from '../../common/validation/schemas.js';

/** 비밀번호가 응답이나 로그에 남지 않도록 요청 본문을 로그에 기록하지 않는다 (access log 는 본문을 쓰지 않는다) */
export const testLoginSchema = z.object({
  username: z
    .string({ error: '아이디를 입력해주세요' })
    .refine((value) => value.trim() !== '', { message: '아이디를 입력해주세요' })
    .check(utf16Length({ max: 100 }))
    .describe('테스트 계정 아이디'),
  password: z
    .string({ error: '비밀번호를 입력해주세요' })
    .refine((value) => value.trim() !== '', { message: '비밀번호를 입력해주세요' })
    .check(utf16Length({ max: 72 })),
});

export type TestLoginRequest = z.infer<typeof testLoginSchema>;
