import { z } from 'zod';
import { cn } from '@/lib/utils.ts';

export const MILESTONE_STATUS_VALUES = [
  'PLANNED',
  'IN_PROGRESS',
  'DONE',
] as const;

export const milestoneStatusSchema = z.enum(MILESTONE_STATUS_VALUES);
export type MilestoneStatus = z.infer<typeof milestoneStatusSchema>;

type MilestoneStatusConfig = {
  label: string;
  badgeColor: string;
  textColor: string;
};

export const MILESTONE_STATUS_CONFIG: Record<
  MilestoneStatus,
  MilestoneStatusConfig
> = {
  PLANNED: {
    label: 'Planned',
    badgeColor: cn('bg-purple-400'),
    textColor: cn('text-purple-800'),
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeColor: cn('bg-blue-400'),
    textColor: cn('text-blue-800'),
  },
  DONE: {
    label: 'Done',
    badgeColor: cn('bg-green-400'),
    textColor: cn('text-green-800'),
  },
};
