import type { ProjectStatus } from '@/features/project/constants/projectStatus.ts';

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  progress: number; // 0-100
  milestoneCount: number;
  ticketCount: number;
  updatedAt: string; // ISO date string
}
