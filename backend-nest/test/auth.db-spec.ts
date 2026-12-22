import { createHash } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from '../src/auth/auth.constants.js';
import { OAuthErrorCode, OAuthFailure } from '../src/auth/oauth-error-code.js';
import { sessions, users } from '../src/db/schema/index.js';
import { createAuthApp, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { createTestDb, type TestDb } from './support/test-db.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe('인증', () => {
  let t: TestDb;
  let apps: AuthApp[] = [];

  beforeAll(async () => {
    t = await createTestDb();
  });
  afterEach(async () => {
    await Promise.all(apps.map((app) => app.close()));
    apps = [];
    await t.db.delete(sessions);
  });
  afterAll(async () => {
    await t.close();
  });

  async function start(env: Record<string, string> = {}, clock?: string | Date) {
    const app = await createAuthApp(t, env);
    if (clock) app.clock.set(clock);
    apps.push(app);
    return app;
  }

  /** 테스트 계정으로 로그인한 브라우저 */
  async function loggedIn(app: AuthApp): Promise<Browser> {
    const browser = app.browser();
    await browser.get('/t/open'); // XSRF-TOKEN 쿠키를 받는다
    const res = await browser.post('/api/auth/test-login', {
      body: { username: 'tester', password: 'correct-password' },
    });
    expect(res.status).toBe(200);
    return browser;
  }

  describe('CSRF', () => {
    it('응답에 XSRF-TOKEN 쿠키를 내려준다 (JS 가 읽어야 하므로 HttpOnly 가 아니다)', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const header = browser.setCookieHeader('XSRF-TOKEN')!;
      expect(header).toBeDefined();
      expect(header).not.toMatch(/httponly/i);
      expect(header).toMatch(/SameSite=Lax/i);
      expect(header).toMatch(/Path=\//);
      expect(browser.cookies.get('XSRF-TOKEN')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });

    it('이미 쿠키가 있으면 다시 발급하지 않는다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      await browser.get('/t/open');
      expect(browser.setCookieHeader('XSRF-TOKEN')).toBeUndefined();
    });

    it('Secure 속성은 설정을 따른다', async () => {
      const app = await start({ SESSION_COOKIE_SECURE: 'true' });
      const browser = app.browser();
      await browser.get('/t/open');
      expect(browser.setCookieHeader('XSRF-TOKEN')).toMatch(/; Secure/i);
    });

    it('변경 요청에 헤더가 없으면 403 CSRF_TOKEN_INVALID', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/t/write', { csrf: false });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('헤더가 쿠키와 다르면 403', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/t/write', { headers: { 'X-XSRF-TOKEN': 'x'.repeat(43) } });
      expect(res.status).toBe(403);
    });

    it('쿠키 자체가 없는 첫 변경 요청도 403 (공격자는 토큰을 알 수 없다)', async () => {
      const app = await start();
      const res = await app.browser().post('/t/write', { headers: { 'X-XSRF-TOKEN': 'x'.repeat(43) } });
      expect(res.status).toBe(403);
    });

    it('헤더가 쿠키와 같으면 통과한다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      expect((await browser.post('/t/write')).status).toBe(401); // CSRF 통과 → 인증 단계에서 401
    });

    it('인증보다 먼저 검사하고, 존재하지 않는 경로에도 적용한다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      expect((await browser.post('/t/write', { csrf: false })).body.error.code).toBe('CSRF_TOKEN_INVALID');
      expect((await browser.post('/nope', { csrf: false })).body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('GET 은 검사하지 않는다', async () => {
      const app = await start();
      expect((await app.browser().get('/t/open')).status).toBe(200);
    });

    it('로그인하면 토큰을 새로 발급한다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const before = browser.cookies.get('XSRF-TOKEN');
      await browser.post('/api/auth/test-login', { body: { username: 'tester', password: 'correct-password' } });
      expect(browser.cookies.get('XSRF-TOKEN')).not.toBe(before);
    });
  });

  describe('인증 가드', () => {
    it('로그인하지 않으면 401 + ApiResponse (리다이렉트하지 않는다)', async () => {
      const app = await start();
      const res = await app.browser().get('/t/secret');
      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' },
        timestamp: expect.any(Number),
      });
      expect((await app.browser().get('/api/auth/me')).status).toBe(401);
    });

    it('@Public 경로와 헬스체크는 로그인 없이 호출할 수 있다', async () => {
      const app = await start();
      expect((await app.browser().get('/t/open')).status).toBe(200);
      expect((await app.browser().get('/actuator/health')).status).toBe(200);
    });

    it('엉뚱한 세션 쿠키는 인증되지 않는다', async () => {
      const app = await start();
      const browser = app.browser();
      browser.cookies.set(SESSION_COOKIE_NAME, 'forged-session-id');
      expect((await browser.get('/t/secret')).status).toBe(401);
    });

    it('로그인하면 @CurrentUser 로 userId 를 받는다', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      const me = (await browser.get('/api/auth/me')).body.data;
      const res = await browser.get('/t/secret');
      expect(res.body.data).toEqual({ userId: me.id });
    });
  });

  describe('테스트 로그인', () => {
    it('성공하면 사용자 정보를 돌려주고 세션 쿠키를 심는다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/api/auth/test-login', {
        body: { username: 'tester', password: 'correct-password' },
      });

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        id: expect.any(Number),
        username: 'tester',
        name: null,
        avatarUrl: null,
        provider: 'TEST',
      });
      const cookie = browser.setCookieHeader(SESSION_COOKIE_NAME)!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).toMatch(/Path=\//);
      expect(cookie).toMatch(new RegExp(`Max-Age=${SESSION_TTL_MS / 1000}`, 'i'));
      expect((await browser.get('/api/auth/me')).body.data.username).toBe('tester');
    });

    it('Secure 속성은 설정을 따른다', async () => {
      const app = await start({ SESSION_COOKIE_SECURE: 'true' });
      const browser = await loggedIn(app);
      expect(browser.lastSetCookies.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`) && /; Secure/i.test(c))).toBe(
        true,
      );
    });

    it('시작할 때 만든 계정의 비밀번호는 해시로 저장된다 (원문이 DB 에 없다)', async () => {
      await start();
      const [user] = await t.db.select().from(users).where(eq(users.username, 'tester'));
      expect(user.passwordHash).toMatch(/^\{scrypt\}/);
      expect(user.passwordHash).not.toContain('correct-password');
    });

    it('아이디나 비밀번호가 틀리면 같은 401 INVALID_CREDENTIALS', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const wrongPassword = await browser.post('/api/auth/test-login', {
        body: { username: 'tester', password: 'nope' },
      });
      const unknownUser = await browser.post('/api/auth/test-login', { body: { username: 'ghost', password: 'nope' } });
      expect(wrongPassword.status).toBe(401);
      expect(wrongPassword.body.error).toEqual(unknownUser.body.error);
      expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(browser.setCookieHeader(SESSION_COOKIE_NAME)).toBeUndefined();
    });

    it('72바이트를 넘는 비밀번호는 실패 처리한다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/api/auth/test-login', {
        body: { username: 'tester', password: '가'.repeat(25) },
      });
      expect(res.status).toBe(401);
    });

    it('입력 검증: 빈 아이디, 빈 비밀번호는 400', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/api/auth/test-login', { body: { username: ' ', password: '' } });
      expect(res.status).toBe(400);
      expect(
        res.body.error.fieldErrors
          .map((e: { field: string }) => e.field)
          .sort((a: string, b: string) => a.localeCompare(b)),
      ).toEqual(['password', 'username']);
      // 비밀번호는 거부된 값으로도 되돌려 보내지 않는다
      expect(JSON.stringify(res.body)).not.toContain('correct-password');
    });

    it('실패가 5번이면 올바른 비밀번호도 429 로 막는다', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      for (let i = 0; i < 5; i++) {
        await browser.post('/api/auth/test-login', { body: { username: 'tester', password: 'wrong' } });
      }
      const res = await browser.post('/api/auth/test-login', {
        body: { username: 'tester', password: 'correct-password' },
      });
      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_LOGIN_ATTEMPTS');
    });

    it('로그인 시각을 기록한다', async () => {
      const app = await start();
      app.clock.set('2026-05-05T05:05:05Z');
      await loggedIn(app);
      const [user] = await t.db.select().from(users).where(eq(users.username, 'tester'));
      expect(user.lastLoginAt?.toISOString()).toBe('2026-05-05T05:05:05.000Z');
    });

    it.each([['prod'], ['test']])('%s 프로필에서는 켜도 등록되지 않는다 (404)', async (profile) => {
      const app = await start({
        APP_PROFILE: profile,
        FRONTEND_URL: 'https://app.example.com',
        ...(profile === 'prod' ? {} : {}),
      });
      const browser = app.browser();
      await browser.get('/t/open');
      const res = await browser.post('/api/auth/test-login', {
        body: { username: 'tester', password: 'correct-password' },
      });
      expect(res.status).toBe(404);
    });

    it('TEST_LOGIN_ENABLED 가 꺼져 있으면 404 이고 계정도 만들지 않는다', async () => {
      await t.db.delete(users).where(eq(users.provider, 'TEST'));
      const app = await start({ TEST_LOGIN_ENABLED: 'false' });
      const browser = app.browser();
      await browser.get('/t/open');
      expect(
        (await browser.post('/api/auth/test-login', { body: { username: 'tester', password: 'correct-password' } }))
          .status,
      ).toBe(404);
      expect(await t.db.select().from(users).where(eq(users.provider, 'TEST'))).toEqual([]);
    });
  });

  describe('세션', () => {
    it('서버를 재시작해도 로그인이 유지된다 (세션이 DB 에 있다)', async () => {
      const first = await start();
      const browser = await loggedIn(first);
      await first.close();
      apps = [];

      const restarted = await start();
      const sameBrowser = restarted.browser();
      for (const [name, value] of browser.cookies) sameBrowser.cookies.set(name, value);
      const res = await sameBrowser.get('/api/auth/me');
      expect(res.status).toBe(200);
      expect(res.body.data.username).toBe('tester');
    });

    it('세션 ID 원문은 DB 에 없고 SHA-256 해시만 있다', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      const sessionId = browser.cookies.get(SESSION_COOKIE_NAME)!;
      const rows = await t.db.select().from(sessions);
      expect(rows).toHaveLength(1);
      expect(rows[0].idHash).toBe(createHash('sha256').update(sessionId).digest('hex'));
      expect(rows[0].idHash).not.toBe(sessionId);
      expect(sessionId).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });

    it('로그인할 때마다 새 세션을 만들고, 로그인 전에 알던 세션 ID 는 쓸 수 없다 (세션 고정 방지)', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      browser.cookies.set(SESSION_COOKIE_NAME, 'attacker-chosen-session-id');
      await browser.post('/api/auth/test-login', { body: { username: 'tester', password: 'correct-password' } });
      const issued = browser.cookies.get(SESSION_COOKIE_NAME)!;
      expect(issued).not.toBe('attacker-chosen-session-id');

      const attacker = app.browser();
      attacker.cookies.set(SESSION_COOKIE_NAME, 'attacker-chosen-session-id');
      expect((await attacker.get('/t/secret')).status).toBe(401);
    });

    it('유휴 7일이 지나면 만료되고, 로그인할 때 만료된 세션을 정리한다', async () => {
      const app = await start({}, '2026-03-01T00:00:00Z');
      const browser = await loggedIn(app);

      app.clock.set(new Date(Date.parse('2026-03-01T00:00:00Z') + 7 * DAY - 1000));
      expect((await browser.get('/t/secret')).status).toBe(200);
      // 위 요청이 만료를 연장했으므로, 연장 없이 만료를 보려면 더 오래 기다린다
      app.clock.set(new Date(Date.parse('2026-03-01T00:00:00Z') + 14 * DAY + 1000));
      expect((await browser.get('/t/secret')).status).toBe(401);
      expect(await t.db.select().from(sessions)).toHaveLength(1); // 만료되었지만 아직 지워지지는 않았다

      await loggedIn(app); // 새 로그인이 만료된 세션을 정리한다
      expect(await t.db.select().from(sessions)).toHaveLength(1);
    });

    it('1시간 안에는 만료를 연장하지 않고, 지나면 연장하고 쿠키를 갱신한다', async () => {
      const app = await start({}, '2026-03-01T00:00:00Z');
      const browser = await loggedIn(app);
      const start0 = Date.parse('2026-03-01T00:00:00Z');

      app.clock.set(new Date(start0 + 30 * 60 * 1000));
      await browser.get('/t/secret');
      expect(browser.setCookieHeader(SESSION_COOKIE_NAME)).toBeUndefined();
      expect((await t.db.select().from(sessions))[0].expiresAt.getTime()).toBe(start0 + SESSION_TTL_MS);

      app.clock.set(new Date(start0 + 2 * HOUR));
      await browser.get('/t/secret');
      expect(browser.setCookieHeader(SESSION_COOKIE_NAME)).toMatch(/Max-Age=604800/);
      expect((await t.db.select().from(sessions))[0].expiresAt.getTime()).toBe(start0 + 2 * HOUR + SESSION_TTL_MS);
    });

    it('사용자가 삭제되면 세션도 사라진다', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      await t.db.delete(users).where(eq(users.username, 'tester'));
      expect((await browser.get('/t/secret')).status).toBe(401);
      expect(await t.db.select().from(sessions)).toEqual([]);
    });
  });

  describe('로그아웃', () => {
    it('204, 서버의 세션을 지우고 쿠키를 만료시킨다', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      const res = await browser.post('/api/auth/logout');
      expect(res.status).toBe(204);
      expect(res.text).toBe('');
      expect(browser.setCookieHeader(SESSION_COOKIE_NAME)).toMatch(/Expires=.*1970|Max-Age=0/i);
      expect(await t.db.select().from(sessions)).toEqual([]);
      expect((await browser.get('/api/auth/me')).status).toBe(401);
    });

    it('훔친 세션 쿠키도 로그아웃하면 쓸 수 없다 (서버에서 폐기)', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      const stolen = app.browser();
      stolen.cookies.set(SESSION_COOKIE_NAME, browser.cookies.get(SESSION_COOKIE_NAME)!);
      expect((await stolen.get('/t/secret')).status).toBe(200);
      await browser.post('/api/auth/logout');
      expect((await stolen.get('/t/secret')).status).toBe(401);
    });

    it('로그인하지 않아도 204', async () => {
      const app = await start();
      const browser = app.browser();
      await browser.get('/t/open');
      expect((await browser.post('/api/auth/logout')).status).toBe(204);
    });

    it('CSRF 토큰이 없으면 403', async () => {
      const app = await start();
      const browser = await loggedIn(app);
      expect((await browser.post('/api/auth/logout', { csrf: false })).status).toBe(403);
      expect((await browser.get('/api/auth/me')).status).toBe(200); // 로그아웃되지 않았다
    });
  });

  describe('GitHub 로그인', () => {
    /** state 쿠키를 받는 첫 단계까지 진행하고, 그 state 값을 돌려준다 */
    async function begin(browser: Browser): Promise<string> {
      const res = await browser.get('/api/auth/github');
      expect(res.status).toBe(302);
      return new URL(res.headers.location).searchParams.get('state')!;
    }

    it('GitHub 로 보내면서 state 를 HttpOnly 쿠키에 저장한다', async () => {
      const app = await start();
      const browser = app.browser();
      const res = await browser.get('/api/auth/github');

      expect(res.status).toBe(302);
      const location = new URL(res.headers.location);
      expect(location.origin).toBe('https://github.test');
      const state = location.searchParams.get('state')!;
      expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(browser.cookies.get('PMS_OAUTH_STATE')).toBe(state);
      const cookie = browser.setCookieHeader('PMS_OAUTH_STATE')!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Path=\/api\/auth/);
      expect(cookie).toMatch(/Max-Age=600/);
      // 콜백 주소는 요청의 주소로 만든다
      expect(decodeURIComponent(location.searchParams.get('redirect_uri')!)).toMatch(
        /^http:\/\/127\.0\.0\.1:\d+\/api\/auth\/github\/callback$/,
      );
    });

    it('GITHUB_REDIRECT_URI 가 있으면 그 값을 쓴다', async () => {
      const app = await start({ GITHUB_REDIRECT_URI: 'https://pms.example.com/api/auth/github/callback' });
      const res = await app.browser().get('/api/auth/github');
      expect(new URL(res.headers.location).searchParams.get('redirect_uri')).toBe(
        'https://pms.example.com/api/auth/github/callback',
      );
    });

    it('OAuth 앱이 설정되지 않았으면 404', async () => {
      const app = await start({ GITHUB_CLIENT_ID: '', GITHUB_CLIENT_SECRET: '' });
      expect((await app.browser().get('/api/auth/github')).status).toBe(404);
    });

    it('성공하면 사용자를 만들고 세션을 심고 프론트 홈으로 보낸다', async () => {
      const app = await start();
      const browser = app.browser();
      const state = await begin(browser);
      const before = browser.cookies.get('XSRF-TOKEN');

      const res = await browser.get(`/api/auth/github/callback?code=the-code&state=${state}`);

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('http://front.test/');
      expect(app.github.calls).toEqual([
        { code: 'the-code', redirectUri: expect.stringMatching(/\/api\/auth\/github\/callback$/) },
      ]);
      expect(browser.cookies.has('PMS_OAUTH_STATE')).toBe(false); // state 는 한 번만 쓴다
      expect(browser.cookies.get('XSRF-TOKEN')).not.toBe(before); // CSRF 토큰 새로 발급

      const me = (await browser.get('/api/auth/me')).body.data;
      expect(me).toEqual({
        id: expect.any(Number),
        username: 'octocat',
        name: '옥토캣',
        avatarUrl: 'https://avatars.test/1.png',
        provider: 'GITHUB',
      });
      const [user] = await t.db.select().from(users).where(eq(users.githubId, 1001));
      expect(user.id).toBe(me.id);
      expect(user.lastLoginAt).toBeInstanceOf(Date);
    });

    it('다시 로그인하면 같은 사용자를 숫자 ID 로 찾아 바뀐 프로필만 갱신한다', async () => {
      const app = await start();
      const first = app.browser();
      await first.get(`/api/auth/github/callback?code=c&state=${await begin(first)}`);
      const id = (await first.get('/api/auth/me')).body.data.id;

      app.github.profile = { id: 1001, login: 'renamed', name: null, avatarUrl: null };
      const second = app.browser();
      await second.get(`/api/auth/github/callback?code=c&state=${await begin(second)}`);

      const me = (await second.get('/api/auth/me')).body.data;
      expect(me).toMatchObject({ id, username: 'renamed', name: null, avatarUrl: null });
      expect(await t.db.select().from(users).where(eq(users.githubId, 1001))).toHaveLength(1);
    });

    it('동시에 처음 로그인해도 사용자는 한 명만 생긴다', async () => {
      const app = await start();
      app.github.profile = { id: 1001, login: 'racer', name: null, avatarUrl: null };
      await t.db.delete(users).where(eq(users.githubId, 1001));
      const results = await Promise.all(
        Array.from({ length: 8 }, async () => {
          const browser = app.browser();
          return browser.get(`/api/auth/github/callback?code=c&state=${await begin(browser)}`);
        }),
      );
      expect(results.map((r) => r.headers.location)).toEqual(Array(8).fill('http://front.test/'));
      expect(await t.db.select().from(users).where(eq(users.githubId, 1001))).toHaveLength(1);
    });

    it('허용 목록에 없는 계정은 not_allowed 로 보내고 사용자도 세션도 만들지 않는다', async () => {
      const app = await start();
      app.github.profile = { id: 9999, login: 'stranger', name: null, avatarUrl: null };
      const browser = app.browser();
      const res = await browser.get(`/api/auth/github/callback?code=c&state=${await begin(browser)}`);

      expect(res.headers.location).toBe('http://front.test/login?error=not_allowed');
      expect(await t.db.select().from(users).where(eq(users.githubId, 9999))).toEqual([]);
      expect(browser.cookies.has(SESSION_COOKIE_NAME)).toBe(false);
    });

    it('state 가 다르거나 쿠키가 없으면 invalid_state 이고 GitHub 에 묻지 않는다', async () => {
      const app = await start();
      const browser = app.browser();
      await begin(browser);
      const mismatch = await browser.get('/api/auth/github/callback?code=c&state=forged');
      expect(mismatch.headers.location).toBe('http://front.test/login?error=invalid_state');

      const noCookie = await app.browser().get('/api/auth/github/callback?code=c&state=whatever');
      expect(noCookie.headers.location).toBe('http://front.test/login?error=invalid_state');

      const noState = app.browser();
      await begin(noState);
      expect((await noState.get('/api/auth/github/callback?code=c')).headers.location).toBe(
        'http://front.test/login?error=invalid_state',
      );
      expect(app.github.calls).toEqual([]);
    });

    it('state 는 한 번만 쓸 수 있다 (재사용 불가)', async () => {
      const app = await start();
      const browser = app.browser();
      const state = await begin(browser);
      await browser.get(`/api/auth/github/callback?code=c&state=${state}`);
      browser.cookies.delete(SESSION_COOKIE_NAME);
      const replay = await browser.get(`/api/auth/github/callback?code=c&state=${state}`);
      expect(replay.headers.location).toBe('http://front.test/login?error=invalid_state');
    });

    it('사용자가 거부하면 access_denied, GitHub 오류는 github_error', async () => {
      const app = await start();
      const denied = app.browser();
      await begin(denied);
      expect((await denied.get('/api/auth/github/callback?error=access_denied')).headers.location).toBe(
        'http://front.test/login?error=access_denied',
      );
      const other = app.browser();
      await begin(other);
      expect((await other.get('/api/auth/github/callback?error=redirect_uri_mismatch')).headers.location).toBe(
        'http://front.test/login?error=github_error',
      );
    });

    it('코드가 없으면 github_error', async () => {
      const app = await start();
      const browser = app.browser();
      const state = await begin(browser);
      expect((await browser.get(`/api/auth/github/callback?state=${state}`)).headers.location).toBe(
        'http://front.test/login?error=github_error',
      );
    });

    it('GitHub 통신 실패는 github_error, 예상 못 한 에러는 server_error 로 보낸다', async () => {
      const app = await start();
      app.github.failure = new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, '토큰 교환 HTTP 500');
      const failing = app.browser();
      expect(
        (await failing.get(`/api/auth/github/callback?code=c&state=${await begin(failing)}`)).headers.location,
      ).toBe('http://front.test/login?error=github_error');

      app.github.failure = new Error('unexpected');
      const crashing = app.browser();
      expect(
        (await crashing.get(`/api/auth/github/callback?code=c&state=${await begin(crashing)}`)).headers.location,
      ).toBe('http://front.test/login?error=server_error');
    });

    it('프론트로 보내는 에러 값은 정해진 목록뿐이다 (GitHub 가 보낸 임의 문자열을 주소에 넣지 않는다)', async () => {
      const app = await start();
      const browser = app.browser();
      await begin(browser);
      const res = await browser.get('/api/auth/github/callback?error=%0d%0aSet-Cookie:x=y&error_description=<script>');
      expect(res.headers.location).toBe('http://front.test/login?error=github_error');
    });
  });
});
