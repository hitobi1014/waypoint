import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import pg from 'pg';

const ROOT = join(import.meta.dirname, '../..');
export const PG_PORT = 55432;
const PG_CONTAINER = 'pms-compare-pg';
const PG_USER = 'cmp';
const PG_PASSWORD = 'cmp';
export const DB_URLS = {
  kotlin: `postgres://${PG_USER}:${PG_PASSWORD}@localhost:${PG_PORT}/kotlin_cmp`,
  nest: `postgres://${PG_USER}:${PG_PASSWORD}@localhost:${PG_PORT}/nest_cmp`,
};
export const PORTS = { kotlin: 18081, nest: 18082 };
export const TEST_ACCOUNT = { username: 'compare', password: 'compare-pass-1234' };

const children: ChildProcess[] = [];
let startedContainer = false;

const run = (command: string, args: string[], cwd = ROOT) => {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} 실패\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
};

/** 비교 전용 PostgreSQL 컨테이너를 띄운다. 이미 떠 있으면 재사용하고, 우리가 띄운 것만 종료한다 */
export async function startDatabase(): Promise<void> {
  const running = spawnSync('docker', ['ps', '-q', '--filter', `name=^${PG_CONTAINER}$`], {
    encoding: 'utf8',
  }).stdout.trim();
  if (!running) {
    spawnSync('docker', ['rm', '-f', PG_CONTAINER]);
    run('docker', [
      'run',
      '-d',
      '--name',
      PG_CONTAINER,
      '-e',
      `POSTGRES_USER=${PG_USER}`,
      '-e',
      `POSTGRES_PASSWORD=${PG_PASSWORD}`,
      '-e',
      'TZ=Asia/Seoul',
      '-p',
      `${PG_PORT}:5432`,
      'postgres:17',
    ]);
    startedContainer = true;
  }
  const adminUrl = `postgres://${PG_USER}:${PG_PASSWORD}@localhost:${PG_PORT}/postgres`;
  let admin = new pg.Client({ connectionString: adminUrl });
  for (let i = 0; ; i++) {
    try {
      await admin.connect();
      break;
    } catch (error) {
      if (i > 60) throw error;
      admin = new pg.Client({ connectionString: adminUrl }); // 연결이 끊긴 클라이언트는 다시 쓸 수 없다
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  for (const name of ['kotlin_cmp', 'nest_cmp']) {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  }
  await admin.end();
}

/** Nest 쪽 DB 에는 V1~V16 을 직접 적용한다. (Kotlin 은 기동할 때 자기 Flyway 로 V1~V15 를 적용한다) */
export async function migrateNestDatabase(): Promise<void> {
  const { applyMigrations } = await import('../test/support/migrations.ts');
  const client = new pg.Client({ connectionString: DB_URLS.nest });
  await client.connect();
  try {
    await applyMigrations(client);
  } finally {
    await client.end();
  }
}

const baseEnv = (): Record<string, string> => ({
  PATH: process.env.PATH ?? '',
  HOME: process.env.HOME ?? '',
  JAVA_HOME: process.env.JAVA_HOME ?? '',
  TEST_LOGIN_ENABLED: 'true',
  TEST_LOGIN_USERNAME: TEST_ACCOUNT.username,
  TEST_LOGIN_PASSWORD: TEST_ACCOUNT.password,
  SESSION_COOKIE_SECURE: 'false',
  FRONTEND_URL: 'http://localhost:3000',
  GITHUB_CLIENT_ID: 'dummy',
  GITHUB_CLIENT_SECRET: 'dummy',
  ALLOWED_GITHUB_IDS: '1',
});

async function waitForHealth(url: string, name: string, child: ChildProcess, logs: string[]): Promise<void> {
  for (let i = 0; i < 240; i++) {
    if (child.exitCode !== null) throw new Error(`${name} 서버가 종료됐습니다\n${logs.slice(-40).join('')}`);
    try {
      const response = await fetch(url);
      if (response.status < 500) return;
    } catch {
      // 아직 뜨는 중
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${name} 서버가 시간 안에 뜨지 않았습니다\n${logs.slice(-40).join('')}`);
}

function launch(
  name: string,
  command: string,
  args: string[],
  env: Record<string, string>,
  cwd: string,
  logs: string[],
) {
  const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout?.on('data', (chunk) => logs.push(String(chunk)));
  child.stderr?.on('data', (chunk) => logs.push(String(chunk)));
  children.push(child);
  return child;
}

export async function startKotlin(): Promise<void> {
  run('./gradlew', ['bootJar', '-x', 'test', '-q'], join(ROOT, 'backend'));
  const jar = run('sh', ['-c', 'ls build/libs/*.jar | grep -v plain | head -1'], join(ROOT, 'backend')).trim();
  const logs: string[] = [];
  const child = launch(
    'kotlin',
    'java',
    ['-jar', jar],
    {
      ...baseEnv(),
      SPRING_PROFILES_ACTIVE: 'dev',
      PORT: String(PORTS.kotlin),
      DB_URL: `jdbc:postgresql://localhost:${PG_PORT}/kotlin_cmp`,
      DB_USERNAME: PG_USER,
      DB_PASSWORD: PG_PASSWORD,
    },
    join(ROOT, 'backend'),
    logs,
  );
  await waitForHealth(`http://localhost:${PORTS.kotlin}/actuator/health`, 'Kotlin', child, logs);
}

export async function startNest(): Promise<void> {
  const logs: string[] = [];
  const child = launch(
    'nest',
    process.execPath,
    ['dist/main.js'],
    {
      ...baseEnv(),
      APP_PROFILE: 'dev',
      PORT: String(PORTS.nest),
      DATABASE_URL: DB_URLS.nest,
      DB_SSL: 'off',
      LOG_LEVEL: 'warn',
    },
    join(ROOT, 'backend-nest'),
    logs,
  );
  await waitForHealth(`http://localhost:${PORTS.nest}/actuator/health`, 'Nest', child, logs);
}

/** 우리가 띄운 서버와 컨테이너만 종료한다 */
export function stopAll(): void {
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM');
  if (startedContainer) spawnSync('docker', ['rm', '-f', PG_CONTAINER]);
}
