import { check, index, integer, jsonb, pgTable, text, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { date } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { auditColumns, bigintColumn, deletedAtColumn, pk } from './columns.js';
import { PROJECT_STATUSES, type ProjectStatus } from './enums.js';

/** soft delete 대상. 직접 조회하지 말고 ProjectRepository 를 거친다 (`db/active.ts` 참고) */
export const projects = pgTable(
  'projects',
  {
    id: pk(),
    /** 티켓 번호 앞에 붙는 영문 대문자 3글자 (`WAY-12`). 만든 뒤에는 바꾸지 않는다 */
    key: varchar('key', { length: 3 }).notNull(),
    /** 마지막으로 매긴 티켓 번호. DB 트리거만 바꾼다 */
    lastTicketNumber: integer('last_ticket_number').notNull().default(0),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).$type<ProjectStatus>().notNull().default(PROJECT_STATUSES[0]),
    repoUrl: varchar('repo_url', { length: 500 }),
    repoOwner: varchar('repo_owner', { length: 255 }),
    repoName: varchar('repo_name', { length: 255 }),
    startDate: date('start_date', { mode: 'string' }),
    dueDate: date('due_date', { mode: 'string' }),
    ...auditColumns(),
    deletedAt: deletedAtColumn(),
  },
  (t) => [
    check('chk_projects_key', sql`${t.key} ~ '^[A-Z]{3}$'`),
    uniqueIndex('uk_projects_key')
      .on(t.key)
      .where(sql`${t.deletedAt} IS NULL`),
    index('idx_projects_status').on(t.status),
    index('idx_projects_deleted_at').on(t.deletedAt),
    index('idx_projects_due_date')
      .on(t.dueDate)
      .where(sql`${t.deletedAt} IS NULL`),
  ],
);

export const projectMeta = pgTable('project_meta', {
  id: pk(),
  projectId: bigintColumn('project_id')
    .notNull()
    .unique()
    .references(() => projects.id, { onDelete: 'cascade' }),
  techStack: text('tech_stack'),
  links: jsonb('links'),
  aiSummary: text('ai_summary'),
  ...auditColumns(),
});

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;
export type ProjectMetaRow = typeof projectMeta.$inferSelect;
