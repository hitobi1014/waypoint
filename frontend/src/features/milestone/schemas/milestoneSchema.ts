import { isValid, parseISO, startOfDay } from 'date-fns';
import { z } from 'zod';
import { stringWithMaxLength } from '@/lib/zodString.ts';
import { milestoneStatusSchema } from '@/features/milestone/constants/milestoneStatus.ts';

export const MILESTONE_TITLE_MAX_LENGTH = 100;
// 설명은 마크다운이라 기호까지 길이에 포함된다. 백엔드 DTO 검증과 같은 값을 유지한다
export const MILESTONE_DESCRIPTION_MAX_LENGTH = 5000;

export interface ProjectDateRange {
  startDate?: string | null; // 'yyyy-MM-dd'
  dueDate?: string | null; // 'yyyy-MM-dd'
}

const toDay = (value?: string | null) => {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? startOfDay(date) : null;
};

// 마일스톤 기간은 프로젝트 기간 안에 있어야 한다 (서버 검증과 동일). 프로젝트 날짜가 없으면 해당 경계는 검증하지 않는다.
export const createMilestoneSchema = (projectRange: ProjectDateRange = {}) => {
  const projectStart = toDay(projectRange.startDate);
  const projectDue = toDay(projectRange.dueDate);
  const isOutOfRange = (date: Date) =>
    (!!projectStart && startOfDay(date) < projectStart) ||
    (!!projectDue && startOfDay(date) > projectDue);

  return z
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
      description: stringWithMaxLength(
        MILESTONE_DESCRIPTION_MAX_LENGTH,
        `마일스톤 설명은 ${MILESTONE_DESCRIPTION_MAX_LENGTH}자 이하여야 합니다.`,
      ).nullish(),

      // 별도 검증 필요시 refine 추가
      startDate: z.date().nullish(),
      dueDate: z.date().nullish(),
      status: milestoneStatusSchema, // 수정상태에서만 확인
    })
    .refine(
      ({ startDate, dueDate }) =>
        !startDate || !dueDate || startDate <= dueDate,
      { message: '종료일은 시작일 이후여야 합니다', path: ['dueDate'] },
    )
    .superRefine(({ startDate, dueDate }, ctx) => {
      if (startDate && isOutOfRange(startDate)) {
        ctx.addIssue({
          code: 'custom',
          message: '시작일은 프로젝트 기간 안이어야 합니다',
          path: ['startDate'],
        });
      }
      if (dueDate && isOutOfRange(dueDate)) {
        ctx.addIssue({
          code: 'custom',
          message: '종료일은 프로젝트 기간 안이어야 합니다',
          path: ['dueDate'],
        });
      }
    });
};

export type MilestoneFormValues = z.infer<
  ReturnType<typeof createMilestoneSchema>
>;
