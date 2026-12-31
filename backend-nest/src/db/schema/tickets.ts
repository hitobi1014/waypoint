import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import { auditColumns, bigintColumn, pk, timestamptz } from './columns.js';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type ActivityLogType,
  type TicketPriority,
  type TicketStatus,
} from './enums.js';
import { milestones } from './milestones.js';
import { projects } from './projects.js';

/**
 * 티켓과 서브태스크(`parent_ticket_id` 자기 참조, 1 depth). hard delete.
 * `deleted_at` 컬럼은 V1 에 있지만 쓰지 않는 죽은 컬럼이라 매핑하지 않는다.
 */
export const tickets = pgTable(
  'tickets',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    /** 프로젝트 안의 순번. INSERT 때 DB 트리거(V19)가 매기므로 값을 넣지 않는다 */
    number: integer('number').notNull().default(0),
    milestoneId: bigintColumn('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).$type<TicketStatus>().notNull().default(TICKET_STATUSES[0]),
    priority: varchar('priority', { length: 50 }).$type<TicketPriority>().notNull().default(TICKET_PRIORITIES[1]),
    dueDate: date('due_date', { mode: 'string' }),
    estimatedHours: numeric('estimated_hours', { precision: 10, scale: 2, mode: 'number' }),
    externalRef: varchar('external_ref', { length: 255 }),
    position: integer('position').notNull().default(0),
    ...auditColumns(),
    parentTicketId: bigintColumn('parent_ticket_id').references((): AnyPgColumn => tickets.id, {
      onDelete: 'cascade',
    }),
  },
  (t) => [
    check('chk_tickets_not_self_parent', sql`${t.parentTicketId} IS NULL OR ${t.parentTicketId} <> ${t.id}`),
    check('chk_tickets_number', sql`${t.number} > 0`),
    unique('uk_tickets_project_number').on(t.projectId, t.number),
    index('idx_tickets_project_id').on(t.projectId),
    index('idx_tickets_milestone_id').on(t.milestoneId),
    index('idx_tickets_status').on(t.status),
    index('idx_tickets_priority').on(t.priority),
    index('idx_tickets_position').on(t.position),
    index('idx_tickets_parent_ticket_id').on(t.parentTicketId),
    index('idx_tickets_project_status').on(t.projectId, t.status),
    index('idx_tickets_milestone')
      .on(t.milestoneId)
      .where(sql`${t.milestoneId} IS NOT NULL`),
    index('idx_tickets_updated_at')
      .on(t.projectId, t.updatedAt.desc())
      .where(sql`${t.status} <> 'DONE'`),
  ],
);

export const labels = pgTable('labels', {
  id: pk(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  color: varchar('color', { length: 7 }).notNull(),
  description: varchar('description', { length: 255 }),
});

export const ticketLabels = pgTable(
  'ticket_labels',
  {
    ticketId: bigintColumn('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    labelId: bigintColumn('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.ticketId, t.labelId] }), index('idx_ticket_labels_label_id').on(t.labelId)],
);

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: pk(),
    ticketId: bigintColumn('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 50 }).$type<ActivityLogType>().notNull(),
    content: text('content'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('idx_activity_logs_ticket_id').on(t.ticketId),
    index('idx_activity_logs_type').on(t.type),
    index('idx_activity_logs_created_at').on(t.createdAt.desc()),
  ],
);

export type TicketRow = typeof tickets.$inferSelect;
export type NewTicketRow = typeof tickets.$inferInsert;
export type LabelRow = typeof labels.$inferSelect;
export type ActivityLogRow = typeof activityLogs.$inferSelect;
