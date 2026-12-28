import { createHash } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SESSION_COOKIE_NAME } from '../src/auth/auth.constants.js';
import { users } from '../src/db/schema/index.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import { createTestDb, type TestDb } from './support/test-db.js';

const KEY = 'test-api-key';
const API_KEY_SHA256 = createHash('sha256').update(KEY).digest('hex');
const bearer = (key: string) => ({ headers: { Authorization: `Bearer ${key}` } });

describe('API 키 인증', () => {
  let t: TestDb;
  let app: AuthApp | undefined;
  let ownerId: number;

  beforeAll(async () => {
    t = await createTestDb();
  });
  beforeEach(async () => {
    const [owner] = await t.db
      .insert(users)
      .values({ provider: 'GITHUB', githubId: 1001, username: 'octocat' })
      .returning({ id: users.id });
    ownerId = owner.id;
  });
  afterEach(async () => {
    await app?.close();
    app = undefined;
    await t.db.delete(users);
  });
  afterAll(async () => {
    await t.close();
  });

  const start = async (env: Record<string, string> = { API_KEY_SHA256 }) => (app = await createAuthApp(t, env));

  it('올바른 키는 허용된 GitHub 계정으로 인증하고 쿠키를 만들지 않는다', async () => {
    const browser = (await start()).browser();
    const res = await browser.get('/t/secret', bearer(KEY));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ userId: ownerId });
    expect(browser.lastSetCookies).toEqual([]);
  });

  it('변경 요청도 CSRF 토큰 없이 할 수 있다', async () => {
    const res = await (await start()).browser().post('/t/write', bearer(KEY));
    expect(res.status).toBe(201);
  });

  it('틀린 키는 조회 401, 변경 403', async () => {
    const browser = (await start()).browser();
    expect((await browser.get('/t/secret', bearer('wrong'))).status).toBe(401);
    expect((await browser.post('/t/write', { ...bearer('wrong'), csrf: false })).status).toBe(403);
  });

  it('해시 자체는 키로 쓸 수 없다', async () => {
    expect((await (await start()).browser().get('/t/secret', bearer(API_KEY_SHA256))).status).toBe(401);
  });

  it('설정하지 않으면 꺼져 있다', async () => {
    expect((await (await start({ API_KEY_SHA256: '' })).browser().get('/t/secret', bearer(KEY))).status).toBe(401);
  });

  it('계정이 아직 없으면 401', async () => {
    await start();
    await t.db.delete(users).where(eq(users.id, ownerId));
    expect((await app!.browser().get('/t/secret', bearer(KEY))).status).toBe(401);
  });

  it('틀린 키가 붙어도 세션 로그인의 CSRF 검사는 그대로다', async () => {
    const browser = await loginAsTester(await start());
    expect(browser.cookies.has(SESSION_COOKIE_NAME)).toBe(true);
    expect((await browser.post('/t/write', { ...bearer('wrong'), csrf: false })).status).toBe(403);
    expect((await browser.post('/t/write')).status).toBe(201);
  });
});
