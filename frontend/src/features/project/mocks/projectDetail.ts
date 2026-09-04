import type {
  ProjectDetail,
  ProjectTicketSummary,
} from '@/features/project/types.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketPriority } from '@/features/ticket/constants/ticketPriority.ts';

export const mockProjectDetails: Record<string, ProjectDetail> = {
  '1': {
    id: '1',
    name: 'Foundry Core',
    status: 'ACTIVE',
    progress: 45,
    milestoneCount: 3,
    ticketCount: 12,
    updatedAt: '2026-08-20T10:00:00Z',
    description: 'PMS 백엔드 코어 모듈',
    startDate: '2026-06-01',
    endDate: '2026-12-31',
    createdAt: '2026-06-01T09:00:00Z',
    tickets: [
      {
        id: 't1',
        title: 'API 스펙 정의',
        status: 'DONE' as TicketStatus,
        priority: 'HIGH' as TicketPriority,
      },
      {
        id: 't2',
        title: 'DB 마이그레이션',
        status: 'IN_PROGRESS' as TicketStatus,
        priority: 'MEDIUM' as TicketPriority,
      },
    ] satisfies ProjectTicketSummary[],
  },
};
