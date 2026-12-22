import { index, pgTable, varchar } from 'drizzle-orm/pg-core';
import { bigintColumn, timestamptz } from './columns.js';
import { users } from './users.js';

/** 로그인 세션. 기본키는 세션 ID 의 SHA-256 해시(hex)다 */
export const sessions = pgTable(
  'sessions',
  {
    idHash: varchar('id_hash', { length: 64 }).primaryKey(),
    userId: bigintColumn('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    lastAccessedAt: timestamptz('last_accessed_at').notNull(),
    expiresAt: timestamptz('expires_at').notNull(),
  },
  (t) => [index('idx_sessions_user_id').on(t.userId), index('idx_sessions_expires_at').on(t.expiresAt)],
);

export type SessionRow = typeof sessions.$inferSelect;
