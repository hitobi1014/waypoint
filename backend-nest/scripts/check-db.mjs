// Supabase pooler 접속 점검: node --env-file=.env scripts/check-db.mjs
// 서버가 실제로 쓰는 방식(pg Pool, 트랜잭션 안의 FOR UPDATE, statement_timeout)이 이 연결 주소에서 동작하는지 본다.
// 값(비밀번호 등)은 출력하지 않는다.
import pg from 'pg';

const { DATABASE_URL, DB_SSL = 'require', DB_STATEMENT_TIMEOUT_MS = '30000' } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL 이 필요합니다');
  process.exit(2);
}

const url = new URL(DATABASE_URL);
url.searchParams.delete('sslmode');
const pool = new pg.Pool({
  connectionString: url.toString(),
  max: 2,
  ssl: DB_SSL === 'off' ? false : DB_SSL === 'verify' ? true : { rejectUnauthorized: false },
  statement_timeout: Number(DB_STATEMENT_TIMEOUT_MS),
  application_name: 'pms-check',
  connectionTimeoutMillis: 10_000,
});

const results = [];
const check = async (name, fn) => {
  try {
    results.push([name, true, (await fn()) ?? '']);
  } catch (error) {
    results.push([name, false, error.message]);
  }
};

console.log(`대상: ${url.hostname}:${url.port || 5432} (${url.pathname.slice(1)}), 모드 힌트: ${url.port === '6543' ? 'transaction' : 'session/direct'}`);

await check('연결과 SELECT 1', async () => {
  const started = Date.now();
  await pool.query('SELECT 1');
  return `${Date.now() - started}ms`;
});
await check('마이그레이션 적용 상태', async () => {
  const { rows } = await pool.query(
    "SELECT max(version::int) AS latest, count(*)::int AS n FROM flyway_schema_history WHERE success",
  );
  return `최신 V${rows[0].latest}, ${rows[0].n}건`;
});
await check('트랜잭션 안의 FOR UPDATE', async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT 1 FROM users LIMIT 1 FOR UPDATE');
    await client.query('COMMIT');
  } finally {
    client.release();
  }
});
await check('statement_timeout 적용', async () => {
  const { rows } = await pool.query('SHOW statement_timeout');
  const applied = rows[0].statement_timeout;
  // 시작 파라미터를 받아주지 않는 pooler 는 기본값(0 또는 서버 기본)을 돌려준다
  if (applied === '0' || applied === '0ms') throw new Error(`적용되지 않음 (${applied})`);
  return applied;
});
await check('timeout 이 실제로 쿼리를 끊는지', async () => {
  const short = new pg.Client({
    connectionString: url.toString(),
    ssl: DB_SSL === 'off' ? false : { rejectUnauthorized: false },
    statement_timeout: 300,
  });
  await short.connect();
  try {
    await short.query('SELECT pg_sleep(2)');
    throw new Error('2초 쿼리가 끊기지 않음');
  } catch (error) {
    if (!/statement timeout/i.test(error.message)) throw error;
    return '끊김';
  } finally {
    await short.end();
  }
});
await check('동시 연결 2개', async () => {
  await Promise.all([pool.query('SELECT pg_sleep(0.2)'), pool.query('SELECT pg_sleep(0.2)')]);
});

await pool.end();
let failed = 0;
for (const [name, ok, detail] of results) {
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
}
process.exit(failed === 0 ? 0 : 1);
