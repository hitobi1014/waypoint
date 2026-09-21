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
    badgeClassName: cn('bg-purple-100 text-purple-800'),
  },
  ACTIVE: {
    label: '진행 중',
    badgeClassName: cn('bg-blue-100 text-blue-800'),
  },
  ON_HOLD: {
    label: '보류',
    badgeClassName: cn('bg-orange-100 text-orange-800'),
  },
  COMPLETED: {
    label: '완료',
    badgeClassName: cn('bg-green-100 text-green-800'),
  },
  ARCHIVED: {
    label: '보관됨',
    badgeClassName: cn('bg-slate-100 text-slate-800'),
  },
};

// select 등에서 쓸 옵션 배열
export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUS_CONFIG).map(
  ([value, config]) => ({
    value: value as ProjectStatus,
    label: config.label,
  }),
);
