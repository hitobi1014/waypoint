import { boolean, check, date, index, integer, pgTable, unique, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { auditColumns, bigintColumn, pk, timestamptz } from './columns.js';
import { type ExpSourceType } from './enums.js';
import { users } from './users.js';

/**
 * EXP 장부. 레벨과 연속 달성은 저장하지 않고 이 장부에서 계산한다.
 * 같은 원천(source_type, source_id)은 한 번만 지급된다 (동시 요청의 최후 방어선).
 */
export const expEvents = pgTable(
  'exp_events',
  {
    id: pk(),
    userId: bigintColumn('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sourceType: varchar('source_type', { length: 20 }).$type<ExpSourceType>().notNull(),
    sourceId: bigintColumn('source_id').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    amount: integer('amount').notNull(),
    awardedAt: timestamptz('awarded_at').notNull(),
    revokedAt: timestamptz('revoked_at'),
    backfilled: boolean('backfilled').notNull().default(false),
    priority: varchar('priority', { length: 20 }),
    onTime: boolean('on_time').notNull().default(false),
  },
  (t) => [
    unique('uk_exp_events_source').on(t.sourceType, t.sourceId),
    check('ck_exp_events_amount', sql`${t.amount} > 0`),
    index('idx_exp_events_user_awarded').on(t.userId, t.awardedAt),
  ],
);

export const playerProfiles = pgTable('player_profiles', {
  userId: bigintColumn('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  mascotName: varchar('mascot_name', { length: 20 }).notNull().default('몽이'),
  effectsEnabled: boolean('effects_enabled').notNull().default(true),
  seenLevel: integer('seen_level').notNull().default(1),
  ...auditColumns(),
  titleCode: varchar('title_code', { length: 30 }),
  headItem: varchar('head_item', { length: 20 }),
  faceItem: varchar('face_item', { length: 20 }),
  handItem: varchar('hand_item', { length: 20 }),
  achievementsJudgedAt: timestamptz('achievements_judged_at'),
});

export const userAchievements = pgTable(
  'user_achievements',
  {
    id: pk(),
    userId: bigintColumn('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 30 }).notNull(),
    earnedAt: timestamptz('earned_at').notNull(),
    seenAt: timestamptz('seen_at'),
  },
  (t) => [unique('uk_user_achievements_code').on(t.userId, t.code)],
);

export const userQuests = pgTable(
  'user_quests',
  {
    id: pk(),
    userId: bigintColumn('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weekStart: date('week_start', { mode: 'string' }).notNull(),
    code: varchar('code', { length: 30 }).notNull(),
    completedAt: timestamptz('completed_at').notNull(),
    seenAt: timestamptz('seen_at'),
  },
  (t) => [unique('uk_user_quests_week_code').on(t.userId, t.weekStart, t.code)],
);

export const featureLaunches = pgTable('feature_launches', {
  feature: varchar('feature', { length: 30 }).primaryKey(),
  launchedAt: timestamptz('launched_at').notNull(),
});

export type ExpEventRow = typeof expEvents.$inferSelect;
export type NewExpEventRow = typeof expEvents.$inferInsert;
export type PlayerProfileRow = typeof playerProfiles.$inferSelect;
export type UserAchievementRow = typeof userAchievements.$inferSelect;
export type UserQuestRow = typeof userQuests.$inferSelect;
