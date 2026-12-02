import { z } from 'zod';
import { cn } from '@/lib/utils.ts';

export const PROJECT_STATUS_VALUES = [
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'ARCHIVED',
] as const;

export const projectStatusSchema = z.enum(PROJECT_STATUS_VALUES);

export type ProjectStatus = z.infer<typeof projectStatusSchema>;

type StatusConfig = {
  label: string;
  badgeClassName: string;
};

export const PROJECT_STATUS_CONFIG: Record<ProjectStatus, StatusConfig> = {
  PLANNING: {
    label: '계획 중',
    badgeClassName: cn(
      'border-tone-slate-solid bg-transparent text-tone-slate-ink',
    ),
  },
  ACTIVE: {
    label: '진행 중',
    badgeClassName: cn('bg-tone-navy-solid text-white'),
  },
  ON_HOLD: {
    label: '보류',
    badgeClassName: cn(
      'border-tone-amber-solid bg-tone-amber text-tone-amber-ink',
    ),
  },
  COMPLETED: {
    label: '완료',
    badgeClassName: cn(
      'border-tone-olive-solid bg-tone-olive text-tone-olive-ink',
    ),
  },
  ARCHIVED: {
    label: '보관됨',
    badgeClassName: cn('bg-tone-neutral text-tone-neutral-ink'),
  },
};

export const PROJECT_STATUS_ORDER: Record<ProjectStatus, number> = {
  ACTIVE: 0,
  PLANNING: 1,
  ON_HOLD: 2,
  COMPLETED: 3,
  ARCHIVED: 4,
};

// select 등에서 쓸 옵션 배열
export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUS_CONFIG).map(
  ([value, config]) => ({
    value: value as ProjectStatus,
    label: config.label,
  }),
);
