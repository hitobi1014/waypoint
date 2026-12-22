import { bigint, bigserial, timestamp } from 'drizzle-orm/pg-core';

/** `BIGSERIAL PRIMARY KEY`. JS number 로 읽고 쓴다 (안전한 정수 범위 안에서만 쓴다) */
export const pk = () => bigserial('id', { mode: 'number' }).primaryKey();

/** `BIGINT` 열. JS number 로 읽고 쓴다 */
export const bigintColumn = (name: string) => bigint(name, { mode: 'number' });

/** `TIMESTAMPTZ`. JS Date 로 읽고 쓴다 */
export const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/**
 * created_at / updated_at (JPA Auditing 대응).
 * updated_at 은 UPDATE 때 값을 직접 주지 않으면 자동으로 현재 시각이 된다.
 * 갱신 시각을 바꾸고 싶지 않은 UPDATE 는 `updatedAt: table.updatedAt` 처럼 현재 값을 그대로 지정한다.
 */
export const auditColumns = () => ({
  createdAt: timestamptz('created_at').notNull().defaultNow(),
  updatedAt: timestamptz('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date()),
});

/** soft delete 대상 테이블의 `deleted_at` */
export const deletedAtColumn = () => timestamptz('deleted_at');
