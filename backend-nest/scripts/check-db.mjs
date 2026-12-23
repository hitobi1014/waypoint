// Supabase pooler 접속 점검: node scripts/check-db.mjs  (DATABASE_URL 환경변수 필요)
// 서버가 실제로 쓰는 방식(pg Pool, 트랜잭션 안의 FOR UPDATE, statement_timeout)이 이 연결 주소에서 동작하는지 본다.
// 빈 DB(마이그레이션 전)에서도 의미 있는 결과가 나오도록 테이블 없이 확인한다. 값(비밀번호 등)은 출력하지 않는다.
import pg from 'pg';

const { DATABASE_URL, DB_SSL = 'require', DB_STATEMENT_TIMEOUT_MS = '30000' } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL 이 필요합니다');
  process.exit(2);
}

const url = new URL(DATABASE_URL);
url.searchParams.delete('sslmode');
const ssl = DB_SSL === 'off' ? false : DB_SSL === 'verify' ? true : { rejectUnauthorized: false };
const base = { connectionString: url.toString(), ssl, application_name: 'pms-check', connectionTimeoutMillis: 10_000 };

const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push([detail?.skip ? 'SKIP' : 'OK  ', name, detail?.skip ?? detail ?? '']);
  } catch (error) {
    results.push(['FAIL', name, error.message]);
  }
};

/** 연결 하나를 열어 fn 을 실행하고 반드시 닫는다 (실패한 트랜잭션이 다음 검사로 번지지 않게) */
const withClient = async (options, fn) => {
  const client = new pg.Client({ ...base, ...options });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
};

console.log(
  `대상: ${url.hostname}:${url.port || 5432} (${url.pathname.slice(1)}), 모드 힌트: ${url.port === '6543' ? 'transaction' : 'session/direct'}`,
);

await check('연결과 SELECT 1', () =>
  withClient({}, async (client) => {
    const started = Date.now();
    await client.query('SELECT 1');
    return `${Date.now() - started}ms`;
  }),
);

await check('마이그레이션 적용 상태', () =>
  withClient({}, async (client) => {
    const exists = (await client.query("SELECT to_regclass('public.flyway_schema_history') AS t")).rows[0].t;
    if (!exists) return { skip: '아직 마이그레이션 전 (빈 DB)' };
    const { rows } = await client.query(
      'SELECT max(version::int) AS latest, count(*)::int AS n FROM flyway_schema_history WHERE success',
    );
    return `최신 V${rows[0].latest}, ${rows[0].n}건`;
  }),
);

await check('트랜잭션 안의 FOR UPDATE', () =>
  withClient({}, async (client) => {
    try {
      await client.query('BEGIN');
      await client.query('CREATE TEMP TABLE lock_check (x int) ON COMMIT DROP');
      await client.query('INSERT INTO lock_check VALUES (1)');
      await client.query('SELECT x FROM lock_check FOR UPDATE');
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    }
  }),
);

// 참고: 서버는 시작 파라미터가 아니라 접속 후 SET 으로 건다 (src/db/database.ts). 아래 두 검사는 그 이유를 보여 준다.
await check('시작 파라미터 statement_timeout 이 적용되는지', () =>
  withClient({ statement_timeout: Number(DB_STATEMENT_TIMEOUT_MS) }, async (client) => {
    const applied = (await client.query('SHOW statement_timeout')).rows[0].statement_timeout;
    if (applied === '0' || applied === '0ms') throw new Error(`적용되지 않음 (${applied})`);
    return applied;
  }),
);

await check('시작 파라미터 timeout 이 실제로 쿼리를 끊는지', () =>
  withClient({ statement_timeout: 300 }, async (client) => {
    try {
      await client.query('SELECT pg_sleep(2)');
    } catch (error) {
      if (/statement timeout/i.test(error.message)) return '끊김';
      throw error;
    }
    throw new Error('2초 쿼리가 끊기지 않음 (pooler 가 시작 파라미터를 무시하는 것으로 보인다)');
  }),
);

// 대안: 접속한 뒤 SET 으로 건다 (session pooler 는 연결을 계속 같은 백엔드에 붙여 둔다)
await check('접속 후 SET statement_timeout 이 쿼리를 끊는지 (대안)', () =>
  withClient({}, async (client) => {
    await client.query('SET statement_timeout = 300');
    try {
      await client.query('SELECT pg_sleep(2)');
    } catch (error) {
      if (/statement timeout/i.test(error.message)) return '끊김';
      throw error;
    }
    throw new Error('2초 쿼리가 끊기지 않음');
  }),
);

// 서버와 같은 방식: 연결 직후 set_config 까지 마친 뒤에 풀이 연결을 내준다 (src/db/database.ts)
await check('서버 방식(연결 직후 set_config)으로 쿼리를 끊는지', async () => {
  class TimeoutClient extends pg.Client {
    connect(callback) {
      super.connect((error) => {
        if (error) return callback(error);
        this.query("SELECT set_config('statement_timeout', $1, false)", ['300']).then(() => callback(), callback);
      });
    }
  }
  const pool = new pg.Pool({ ...base, max: 2, Client: TimeoutClient });
  try {
    await pool.query('SELECT pg_sleep(2)');
  } catch (error) {
    if (/statement timeout/i.test(error.message)) return '끊김';
    throw error;
  } finally {
    await pool.end();
  }
  throw new Error('2초 쿼리가 끊기지 않음');
});

await check('동시 연결 2개', async () => {
  await Promise.all([
    withClient({}, (client) => client.query('SELECT pg_sleep(0.2)')),
    withClient({}, (client) => client.query('SELECT pg_sleep(0.2)')),
  ]);
});

let failed = 0;
for (const [status, name, detail] of results) {
  if (status === 'FAIL') failed++;
  console.log(`${status} ${name}${detail ? `: ${detail}` : ''}`);
}
process.exit(failed === 0 ? 0 : 1);
