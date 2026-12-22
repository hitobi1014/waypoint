import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { inject } from 'vitest';
import { createDatabase, createPool, type Database } from '../../src/db/database.js';
import { TransactionManager } from '../../src/db/transaction-manager.js';
import { TEMPLATE_DB, withDatabase } from './db-global-setup.js';

export interface TestDb {
  url: string;
  pool: pg.Pool;
  db: Database;
  tx: TransactionManager;
  /** 연결을 닫고 이 테스트용 DB 를 지운다 */
  close(): Promise<void>;
}

/** 템플릿 DB 를 복제한 이 테스트 파일 전용 DB 를 만든다 */
export async function createTestDb(options: { poolSize?: number; statementTimeoutMs?: number } = {}): Promise<TestDb> {
  const adminUrl = inject('pgAdminUrl');
  const name = `t_${randomUUID().replaceAll('-', '').slice(0, 16)}`;

  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    // 같은 템플릿에서 동시에 복제하면 실패하므로 한 번에 하나씩 만든다
    await admin.query('SELECT pg_advisory_lock(7361)');
    await admin.query(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DB}`);
    await admin.query('SELECT pg_advisory_unlock(7361)');
  } finally {
    await admin.end();
  }

  const url = withDatabase(adminUrl, name);
  const pool = createPool({
    DATABASE_URL: url,
    DB_POOL_SIZE: options.poolSize ?? 10,
    DB_SSL: 'off',
    DB_STATEMENT_TIMEOUT_MS: options.statementTimeoutMs ?? 30_000,
  });
  const db = createDatabase(pool);

  return {
    url,
    pool,
    db,
    tx: new TransactionManager(db),
    async close() {
      await pool.end();
      const cleanup = new pg.Client({ connectionString: adminUrl });
      await cleanup.connect();
      await cleanup.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await cleanup.end();
    },
  };
}
