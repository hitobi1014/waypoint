import { sql } from 'drizzle-orm';
import { check, pgTable, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { AUTH_PROVIDERS, type AuthProvider } from './enums.js';
import { auditColumns, bigintColumn, pk, timestamptz } from './columns.js';

export const users = pgTable(
  'users',
  {
    id: pk(),
    provider: varchar('provider', { length: 20 }).$type<AuthProvider>().notNull(),
    githubId: bigintColumn('github_id'),
    username: varchar('username', { length: 100 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }),
    name: varchar('name', { length: 255 }),
    avatarUrl: varchar('avatar_url', { length: 500 }),
    lastLoginAt: timestamptz('last_login_at'),
    ...auditColumns(),
  },
  (t) => [
    check(
      'ck_users_provider',
      sql`(${t.provider} = ${sql.raw(`'${AUTH_PROVIDERS[0]}'`)} AND ${t.githubId} IS NOT NULL AND ${t.passwordHash} IS NULL) OR (${t.provider} = ${sql.raw(`'${AUTH_PROVIDERS[1]}'`)} AND ${t.githubId} IS NULL AND ${t.passwordHash} IS NOT NULL)`,
    ),
    uniqueIndex('uq_users_github_id').on(t.githubId),
    uniqueIndex('uq_users_test_username')
      .on(t.username)
      .where(sql`${t.provider} = 'TEST'`),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
