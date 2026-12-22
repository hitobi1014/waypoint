import { date, index, pgTable, text, varchar } from 'drizzle-orm/pg-core';
import { auditColumns, bigintColumn, deletedAtColumn, pk } from './columns.js';
import { MILESTONE_STATUSES, type MilestoneStatus } from './enums.js';
import { projects } from './projects.js';

/** soft delete 대상. 직접 조회하지 말고 MilestoneRepository 를 거친다 (`db/active.ts` 참고) */
export const milestones = pgTable(
  'milestones',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    startDate: date('start_date', { mode: 'string' }),
    dueDate: date('due_date', { mode: 'string' }),
    status: varchar('status', { length: 50 }).$type<MilestoneStatus>().notNull().default(MILESTONE_STATUSES[0]),
    ...auditColumns(),
    deletedAt: deletedAtColumn(),
  },
  (t) => [
    index('idx_milestones_project_id').on(t.projectId),
    index('idx_milestones_status').on(t.status),
    index('idx_milestones_deleted_at').on(t.deletedAt),
  ],
);

export type MilestoneRow = typeof milestones.$inferSelect;
export type NewMilestoneRow = typeof milestones.$inferInsert;
