import { Logger } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { AppConfig } from '../config/app-config.js';

/** DI 토큰 */
export const PG_POOL = Symbol('PG_POOL');
export const DATABASE = Symbol('DATABASE');

export type Database = NodePgDatabase;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** 쿼리를 실행하는 대상. 트랜잭션 밖이면 Database, 안이면 Transaction */
export type Executor = Database | Transaction;

const dbLogger = new Logger('DB');
let typesConfigured = false;

/**
 * PostgreSQL BIGINT(int8)는 pg 가 기본으로 문자열을 돌려준다. API 계약이 `id: number` 이므로
 * (COUNT(*) 같은 집계 결과 포함) 전역으로 number 로 읽는다. 안전한 정수 범위를 넘으면 조용히 틀린 값을
 * 쓰지 않고 에러를 낸다.
 * `SUM(bigint)`, `AVG()` 가 돌려주는 NUMERIC 도 같은 이유로 number 로 읽는다 (돈 계산에 쓰지 않는 값만 다룬다).
 */
function configurePgTypes(): void {
  if (typesConfigured) return;
  pg.types.setTypeParser(pg.types.builtins.INT8, (value: string) => {
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed)) {
      throw new RangeError(`BIGINT 값이 JavaScript 의 안전한 정수 범위를 넘습니다: ${value}`);
    }
    return parsed;
  });
  pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value: string) => Number(value));
  typesConfigured = true;
}

/** `sslmode` 쿼리 파라미터는 pg 가 연결 문자열을 우선해 DB_SSL 설정을 덮어쓰므로 제거한다 */
export function stripSslMode(connectionString: string): string {
  const url = new URL(connectionString);
  url.searchParams.delete('sslmode');
  return url.toString();
}

/**
 * 쿼리 제한 시간은 접속 시작 파라미터가 아니라 연결 직후 SET 으로 건다.
 * Supabase pooler 는 시작 파라미터를 무시한다 (확인: scripts/check-db.mjs). 연결이 끝나기 전에 SET 까지 마치므로
 * 풀이 연결을 내주는 시점에는 이미 적용되어 있고, 사용자 쿼리와 겹쳐 실행되지도 않는다.
 */
function createClientClass(statementTimeoutMs: number): typeof pg.Client {
  return class TimeoutClient extends pg.Client {
    override connect(): Promise<this>;
    override connect(callback: (error: Error) => void): void;
    override connect(callback: (error: null, client: this) => void): void;
    override connect(
      callback?: ((error: Error) => void) | ((error: null, client: this) => void),
    ): Promise<this> | void {
      if (!callback) {
        return super.connect().then(async () => {
          await this.applyStatementTimeout();
          return this;
        });
      }
      super.connect((error: Error | null) => {
        if (error) return (callback as (error: Error) => void)(error);
        this.applyStatementTimeout().then(
          () => (callback as (error: null, client: this) => void)(null, this),
          (setError: Error) => (callback as (error: Error) => void)(setError),
        );
      });
    }

    private applyStatementTimeout(): Promise<unknown> {
      return this.query("SELECT set_config('statement_timeout', $1, false)", [String(statementTimeoutMs)]);
    }
  } as typeof pg.Client;
}

export function createPool(
  config: Pick<AppConfig, 'DATABASE_URL' | 'DB_POOL_SIZE' | 'DB_SSL' | 'DB_STATEMENT_TIMEOUT_MS'>,
): pg.Pool {
  configurePgTypes();

  const pool = new pg.Pool({
    connectionString: stripSslMode(config.DATABASE_URL),
    max: config.DB_POOL_SIZE,
    ssl: config.DB_SSL === 'off' ? false : config.DB_SSL === 'verify' ? true : { rejectUnauthorized: false },
    Client: createClientClass(config.DB_STATEMENT_TIMEOUT_MS),
    application_name: 'pms-backend',
    // pooler 가 유휴 연결을 먼저 끊는 일이 있어 짧게 가져간다
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  // 유휴 연결이 끊겨 발생하는 에러를 처리하지 않으면 프로세스가 죽는다
  pool.on('error', (error) => dbLogger.error(`유휴 DB 연결 오류: ${error.message}`));
  return pool;
}

/** `debugSql` 이면 실행하는 SQL(파라미터 제외)을 debug 로그로 남긴다 */
export function createDatabase(pool: pg.Pool, debugSql = false): Database {
  return drizzle(pool, {
    logger: debugSql ? { logQuery: (query) => dbLogger.debug(query) } : false,
  });
}
