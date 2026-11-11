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
    badgeColor: 'bg-tone-neutral-solid',
    textColor: 'text-tone-neutral-ink',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeColor: 'bg-tone-navy-solid',
    textColor: 'text-tone-navy-ink',
  },
  DONE: {
    label: 'Done',
    badgeColor: 'bg-tone-olive-solid',
    textColor: 'text-tone-olive-ink',
  },
};
