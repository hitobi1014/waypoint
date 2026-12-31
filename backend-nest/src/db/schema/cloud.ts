import { sql } from 'drizzle-orm';
import { check, date, index, integer, numeric, pgTable, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { auditColumns, bigintColumn, pk } from './columns.js';
import type { BillingCycle, CloudEnvironment, CloudRole, Currency } from './enums.js';
import { projects } from './projects.js';

/** 요금. 무료면 price, currency, billingCycle 이 모두 null 이다 (체크 제약) */
const billingColumns = () => ({
  /** `billingCycle` 한 번마다 내는 금액 */
  price: numeric('price', { precision: 10, scale: 2, mode: 'number' }),
  currency: varchar('currency', { length: 3 }).$type<Currency>(),
  billingCycle: varchar('billing_cycle', { length: 20 }).$type<BillingCycle>(),
  renewsOn: date('renews_on', { mode: 'string' }),
});

/** 클라우드 로그인 계정. 무료로 쓰려고 같은 플랫폼에 여러 계정을 둘 수 있다. 비밀번호와 키는 저장하지 않는다 */
export const cloudAccounts = pgTable(
  'cloud_accounts',
  {
    id: pk(),
    platform: varchar('platform', { length: 50 }).notNull(),
    /** 이메일이나 아이디 */
    login: varchar('login', { length: 254 }).notNull(),
    plan: varchar('plan', { length: 50 }),
    /** 이 계정에 만들 수 있는 개수. 제한이 없거나 모르면 null */
    slotLimit: integer('slot_limit'),
    consoleUrl: varchar('console_url', { length: 500 }),
    ...billingColumns(),
    memo: varchar('memo', { length: 500 }),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex('uk_cloud_accounts_platform_login').on(sql`LOWER(${t.platform})`, sql`LOWER(${t.login})`),
    check('chk_cloud_accounts_price', sql`num_nonnulls(${t.price}, ${t.currency}, ${t.billingCycle}) IN (0, 3)`),
  ],
);

/** 프로젝트가 쓰는 항목 하나 (운영 DB, 개발 DB 처럼 같은 역할이 여러 개일 수 있다) */
export const cloudUsages = pgTable(
  'cloud_usages',
  {
    id: pk(),
    projectId: bigintColumn('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    accountId: bigintColumn('account_id')
      .notNull()
      .references(() => cloudAccounts.id, { onDelete: 'restrict' }),
    role: varchar('role', { length: 20 }).$type<CloudRole>().notNull(),
    /** 플랫폼 안의 서비스 이름 (Google Cloud 의 Cloud Run). 없으면 플랫폼 이름을 보여 준다 */
    service: varchar('service', { length: 50 }),
    environment: varchar('environment', { length: 20 }).$type<CloudEnvironment>().notNull().default('PRODUCTION'),
    serviceUrl: varchar('service_url', { length: 500 }),
    consoleUrl: varchar('console_url', { length: 500 }),
    logUrl: varchar('log_url', { length: 500 }),
    ...billingColumns(),
    memo: varchar('memo', { length: 500 }),
    ...auditColumns(),
  },
  (t) => [
    index('idx_cloud_usages_project_id').on(t.projectId),
    index('idx_cloud_usages_account_id').on(t.accountId),
    check('chk_cloud_usages_price', sql`num_nonnulls(${t.price}, ${t.currency}, ${t.billingCycle}) IN (0, 3)`),
  ],
);

export type CloudAccountRow = typeof cloudAccounts.$inferSelect;
export type CloudUsageRow = typeof cloudUsages.$inferSelect;
