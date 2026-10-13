import { z } from 'zod';
import { projectStatusSchema } from '@/features/project/constants/projectStatus.ts';

export const createProjectSchema = z
  .object({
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
    description: z
      .string()
      .max(500, '설명은 500자 이하여야 합니다.')
      .optional(),
    status: projectStatusSchema.optional(),
    repoUrl: z.string().max(500).optional(),
    repoOwner: z.string().max(255).optional(),
    repoName: z.string().max(255).optional(),
  })
  .refine((data) => data.dueDate > data.startDate, {
    message: '종료일은 시작일보다 뒤여야 합니다',
    path: ['endDate'], // 에러가 표시될 필드
  });

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
