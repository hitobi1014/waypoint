import { z } from 'zod';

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
    badgeColor: 'bg-purple-400',
    textColor: 'text-purple-800',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeColor: 'bg-blue-400',
    textColor: 'text-blue-800',
  },
  DONE: {
    label: 'Done',
    badgeColor: 'bg-green-400',
    textColor: 'text-green-800',
  },
};
