import { getTableName } from 'drizzle-orm';
import { getTableConfig, type PgColumn } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_TABLES as tables } from '../src/db/schema/all-tables.js';
import { createTestDb, type TestDb } from './support/test-db.js';

/**
 * 스키마 원본은 Flyway SQL 이고 Drizzle 정의는 그 거울이다. 둘이 어긋나면 쿼리가 런타임에서야 깨지므로,
 * 마이그레이션을 적용한 실제 DB 와 Drizzle 정의를 비교해서 어긋나면 여기서 실패하게 한다.
 *
 * 비교하는 것: 테이블/컬럼 존재, 타입, NOT NULL, 기본값 유무, 기본키, 유니크, 일반 인덱스 이름, 외래키(+ON DELETE), 체크 제약 이름.
 * 비교하지 않는 것: 인덱스의 WHERE/표현식 내용, 기본값의 실제 값, 체크 제약의 식.
 */

/** DB 에는 있지만 일부러 매핑하지 않는 컬럼 */
const UNMAPPED_COLUMNS = new Set([
  'tickets.deleted_at', // V1 에 있지만 쓰지 않는 컬럼 (티켓은 hard delete)
]);
const UNMAPPED_INDEXES = new Set(['tickets.idx_tickets_deleted_at']);

function normalizeType(sqlType: string): string {
  return sqlType
    .replace(/^bigserial$/, 'bigint')
    .replace(/^serial$/, 'integer')
    .replace(/^varchar\((\d+)\)$/, 'character varying($1)')
    .replace(/^varchar$/, 'character varying')
    .replace(/, /g, ',');
}

const byName = (a: string, b: string) => a.localeCompare(b);
const fkAction = (action: string | undefined) => action ?? 'no action';
const DB_FK_ACTION: Record<string, string> = {
  a: 'no action',
  c: 'cascade',
  n: 'set null',
  r: 'restrict',
  d: 'set default',
};

function drizzleSnapshot() {
  const snapshot = {
    columns: new Map<string, string>(),
    primaryKeys: new Set<string>(),
    uniques: new Set<string>(),
    indexes: new Set<string>(),
    foreignKeys: new Set<string>(),
    checks: new Set<string>(),
  };
  for (const table of tables) {
    const config = getTableConfig(table);
    const name = config.name;
    for (const column of config.columns as PgColumn[]) {
      snapshot.columns.set(
        `${name}.${column.name}`,
        `${normalizeType(column.getSQLType())} | ${column.notNull ? 'NOT NULL' : 'NULL'} | ${column.hasDefault ? 'DEFAULT' : 'NO DEFAULT'}`,
      );
    }
    // 컬럼에 직접 붙인 .unique() 는 테이블 설정이 아니라 컬럼에 기록된다
    for (const column of config.columns as PgColumn[]) {
      if (column.isUnique) snapshot.uniques.add(`${name}(${column.name})`);
    }
    const pkColumns = config.primaryKeys.length
      ? config.primaryKeys.flatMap((pk) => pk.columns.map((c) => c.name))
      : (config.columns as PgColumn[]).filter((c) => c.primary).map((c) => c.name);
    snapshot.primaryKeys.add(`${name}(${pkColumns.join(',')})`);
    for (const unique of config.uniqueConstraints) {
      snapshot.uniques.add(`${name}(${unique.columns.map((c) => c.name).join(',')})`);
    }
    for (const index of config.indexes) {
      if (index.config.unique) {
        const cols = index.config.columns.map((c) => ('name' in c ? c.name : '<expr>'));
        snapshot.uniques.add(`${name}(${cols.join(',')})`);
      } else {
        snapshot.indexes.add(`${name}.${index.config.name}`);
      }
    }
    for (const foreignKey of config.foreignKeys) {
      const reference = foreignKey.reference();
      snapshot.foreignKeys.add(
        `${name}(${reference.columns.map((c) => c.name).join(',')})->${getTableName(reference.foreignTable)}(${reference.foreignColumns
          .map((c) => c.name)
          .join(',')}) on delete ${fkAction(foreignKey.onDelete)}`,
      );
    }
    for (const check of config.checks) snapshot.checks.add(`${name}.${check.name}`);
  }
  return snapshot;
}

describe('Drizzle 스키마 ↔ 마이그레이션 적용 결과', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
  });
  afterAll(async () => {
    await t.close();
  });

  const expected = drizzleSnapshot();

  it('모든 테이블이 매핑되어 있다', async () => {
    const { rows } = await t.pool.query(
      `SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r'`,
    );
    expect(tables.map((table) => getTableConfig(table).name).sort(byName)).toEqual(
      rows.map((row) => row.relname).sort(byName),
    );
  });

  it('컬럼의 타입, NOT NULL, 기본값 유무가 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT c.relname AS tbl, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS not_null, a.atthasdef AS has_default
      FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped`);
    const actual = new Map<string, string>();
    for (const row of rows) {
      const key = `${row.tbl}.${row.col}`;
      if (UNMAPPED_COLUMNS.has(key)) continue;
      actual.set(
        key,
        `${row.type} | ${row.not_null ? 'NOT NULL' : 'NULL'} | ${row.has_default ? 'DEFAULT' : 'NO DEFAULT'}`,
      );
    }
    expect(Object.fromEntries([...expected.columns].sort(([a], [b]) => a.localeCompare(b)))).toEqual(
      Object.fromEntries([...actual].sort(([a], [b]) => a.localeCompare(b))),
    );
  });

  it('기본키가 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT c.conrelid::regclass::text AS tbl,
             (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ord)
                JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum) AS cols
      FROM pg_constraint c WHERE c.contype = 'p' AND c.connamespace = 'public'::regnamespace`);
    const actual = new Set(rows.map((row) => `${row.tbl}(${row.cols.join(',')})`));
    expect([...expected.primaryKeys].sort(byName)).toEqual([...actual].sort(byName));
  });

  it('유니크 제약과 유니크 인덱스가 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT tbl.relname AS tbl,
             array(SELECT CASE WHEN u.k = 0 THEN '<expr>' ELSE (SELECT attname::text FROM pg_attribute WHERE attrelid = tbl.oid AND attnum = u.k) END
                   FROM unnest(ix.indkey::int2[]) WITH ORDINALITY AS u(k, ord) ORDER BY u.ord) AS cols
      FROM pg_index ix JOIN pg_class tbl ON tbl.oid = ix.indrelid JOIN pg_namespace n ON n.oid = tbl.relnamespace
      WHERE n.nspname = 'public' AND ix.indisunique AND NOT ix.indisprimary`);
    const actual = new Set(rows.map((row) => `${row.tbl}(${row.cols.join(',')})`));
    expect([...expected.uniques].sort(byName)).toEqual([...actual].sort(byName));
  });

  it('일반 인덱스 이름이 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT tbl.relname AS tbl, idx.relname AS name
      FROM pg_index ix JOIN pg_class idx ON idx.oid = ix.indexrelid JOIN pg_class tbl ON tbl.oid = ix.indrelid
        JOIN pg_namespace n ON n.oid = tbl.relnamespace
      WHERE n.nspname = 'public' AND NOT ix.indisunique AND NOT ix.indisprimary`);
    const actual = new Set(rows.map((row) => `${row.tbl}.${row.name}`).filter((key) => !UNMAPPED_INDEXES.has(key)));
    expect([...expected.indexes].sort(byName)).toEqual([...actual].sort(byName));
  });

  it('외래키와 ON DELETE 동작이 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT c.conrelid::regclass::text AS tbl, c.confrelid::regclass::text AS ref_tbl, c.confdeltype AS on_delete,
             (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ord)
                JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum) AS cols,
             (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM unnest(c.confkey) WITH ORDINALITY k(attnum, ord)
                JOIN pg_attribute a ON a.attrelid = c.confrelid AND a.attnum = k.attnum) AS ref_cols
      FROM pg_constraint c WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace`);
    const actual = new Set(
      rows.map(
        (row) =>
          `${row.tbl}(${row.cols.join(',')})->${row.ref_tbl}(${row.ref_cols.join(',')}) on delete ${DB_FK_ACTION[row.on_delete]}`,
      ),
    );
    expect([...expected.foreignKeys].sort(byName)).toEqual([...actual].sort(byName));
  });

  it('체크 제약 이름이 같다', async () => {
    const { rows } = await t.pool.query(`
      SELECT c.conrelid::regclass::text AS tbl, c.conname AS name
      FROM pg_constraint c WHERE c.contype = 'c' AND c.connamespace = 'public'::regnamespace`);
    const actual = new Set(rows.map((row) => `${row.tbl}.${row.name}`));
    expect([...expected.checks].sort(byName)).toEqual([...actual].sort(byName));
  });
});
