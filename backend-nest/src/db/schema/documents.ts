import { bigint, index, pgTable, primaryKey, text, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { auditColumns, bigintColumn, deletedAtColumn, pk, timestamptz } from './columns.js';
import { type TechCategory } from './enums.js';
import { labels } from './tickets.js';
import { milestones } from './milestones.js';
import { projects } from './projects.js';

/**
 * soft delete 대상. 직접 조회하지 말고 DocumentRepository 를 거친다 (`db/active.ts` 참고).
 * `version` 은 낙관적 락용이다 (수정 시 `WHERE version = :읽은 값` + `version + 1`).
 */
export const documents = pgTable(
  'documents',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    milestoneId: bigintColumn('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 200 }).notNull(),
    content: text('content').notNull(),
    pinnedAt: timestamptz('pinned_at'),
    version: bigint('version', { mode: 'number' }).notNull().default(0),
    ...auditColumns(),
    deletedAt: deletedAtColumn(),
  },
  (t) => [index('idx_documents_project_id').on(t.projectId), index('idx_documents_milestone_id').on(t.milestoneId)],
);

export const documentLabels = pgTable(
  'document_labels',
  {
    documentId: bigintColumn('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    labelId: bigintColumn('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.documentId, t.labelId] }), index('idx_document_labels_label_id').on(t.labelId)],
);

export const projectTechStacks = pgTable(
  'project_tech_stacks',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    category: varchar('category', { length: 20 }).$type<TechCategory>().notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    version: varchar('version', { length: 50 }),
    description: varchar('description', { length: 200 }),
    ...auditColumns(),
  },
  (t) => [uniqueIndex('uk_project_tech_stacks_project_name').on(t.projectId, sql`LOWER(${t.name})`)],
);

export type DocumentRow = typeof documents.$inferSelect;
export type NewDocumentRow = typeof documents.$inferInsert;
export type ProjectTechStackRow = typeof projectTechStacks.$inferSelect;
