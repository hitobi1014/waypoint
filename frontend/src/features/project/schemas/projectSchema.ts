import { z } from 'zod';
import { stringWithMaxLength } from '@/lib/zodString.ts';
import { projectStatusSchema } from '@/features/project/constants/projectStatus.ts';

// 설명은 마크다운이라 기호까지 길이에 포함된다. 백엔드 DTO 검증과 같은 값을 유지한다
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000;

export const createProjectSchema = z
  .object({
    // 만들 때만 보낸다. 수정 화면에서는 기존 값을 보여주기만 한다
    key: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, '영문 3글자로 입력해주세요')
      .toUpperCase(),
    name: z
      .string()
      .min(1, '프로젝트 이름은 필수입니다')
      .max(50, '프로젝트 이름은 50자 이하여야 합니다'),
    startDate: z.date({
      error: (issue) =>
        issue.input === undefined
          ? '시작일을 입력해주세요'
          : '올바른 날짜 형식이 아닙니다',
    }),
    dueDate: z.date({
      error: (issue) =>
        issue.input === undefined
          ? '종료일을 입력해주세요'
          : '올바른 날짜 형식이 아닙니다',
    }),
    description: stringWithMaxLength(
      PROJECT_DESCRIPTION_MAX_LENGTH,
      `설명은 ${PROJECT_DESCRIPTION_MAX_LENGTH}자 이하여야 합니다.`,
    ).optional(),
    status: projectStatusSchema.optional(),
    repoUrl: z.string().max(500).optional(),
    repoOwner: z.string().max(255).optional(),
    repoName: z.string().max(255).optional(),
  })
  .refine((data) => data.dueDate > data.startDate, {
    message: '종료일은 시작일보다 뒤여야 합니다',
    path: ['dueDate'], // 에러가 표시될 필드
  });

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
