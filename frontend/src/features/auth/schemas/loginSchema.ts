import { z } from 'zod';

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, '아이디를 입력해주세요.')
    .max(100, '아이디는 100자까지 입력할 수 있습니다.'),
  password: z
    .string()
    .min(1, '비밀번호를 입력해주세요.')
    .max(72, '비밀번호는 72자까지 입력할 수 있습니다.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
