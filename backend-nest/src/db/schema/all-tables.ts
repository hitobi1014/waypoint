import { is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import * as schema from './index.js';

/** 스키마에 정의된 모든 테이블 (검사와 테스트용) */
export const ALL_TABLES: PgTable[] = (Object.values(schema) as unknown[]).filter((value): value is PgTable =>
  is(value, PgTable),
);

/** 내보낸 이름(`projects` 등)과 함께 */
export const ALL_TABLES_BY_EXPORT_NAME: Array<[string, PgTable]> = (
  Object.entries(schema) as Array<[string, unknown]>
).filter((entry): entry is [string, PgTable] => is(entry[1], PgTable));
