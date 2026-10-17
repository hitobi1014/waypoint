import { z } from 'zod';
import { milestoneStatusSchema } from '@/features/milestone/constants/milestoneStatus.ts';

export const MILESTONE_TITLE_MAX_LENGTH = 100;

export const milestoneSchema = z
  .object({
    // 필수: 타이틀, 프로젝트ID
    // 타이틀
    title: z
      .string()
      .min(1, '마일스톤 제목은 필수입니다.')
      .max(
        MILESTONE_TITLE_MAX_LENGTH,
        `마일스톤 제목은 ${MILESTONE_TITLE_MAX_LENGTH}자 이하여야 합니다.`,
      ),

    projectId: z.number({ error: '프로젝트를 선택해주세요' }),

    // 선택: 설명, 시작일, 종료일, 상태(수정인 경우에만 검증)
    description: z
      .string()
      .max(2000, '마일스톤 설명은 2000자 이하여야 합니다.')
      .nullish(),

    // 별도 검증 필요시 refine 추가
    startDate: z.date().nullish(),
    dueDate: z.date().nullish(),
    status: milestoneStatusSchema, // 수정상태에서만 확인
  })
  .refine(
    ({ startDate, dueDate }) => !startDate || !dueDate || startDate <= dueDate,
    { message: '종료일은 시작일 이후여야 합니다', path: ['dueDate'] },
  );

export type MilestoneFormValues = z.infer<typeof milestoneSchema>;
