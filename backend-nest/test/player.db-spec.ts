import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { expEvents, users, type ExpSourceType } from '../src/db/schema/index.js';
import { PlayerModule } from '../src/player/player.module.js';
import { PlayerService } from '../src/player/player.service.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

/** 서울 2026-12-10(목) 12:00 */
const NOW = new Date('2026-12-10T03:00:00Z');

describe('플레이어 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let me: number;
  let other: number;
  let nextSourceId = 0;

  beforeAll(async () => {
    t = await createTestDb();
    app = await createAuthApp(t, {}, undefined, [PlayerModule]);
    app.clock.set(NOW);
    browser = await loginAsTester(app);
    [{ id: me }] = await t.db.select({ id: users.id }).from(users);
    [{ id: other }] = await t.db
      .insert(users)
      .values({ provider: 'GITHUB', githubId: 2, username: 'other' })
      .returning({ id: users.id });
  });
  beforeEach(() => {
    app.clock.set(NOW);
  });
  afterEach(async () => {
    await clearProjects(t); // exp_events 포함
    await t.pool.query('DELETE FROM player_profiles');
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  /** 이력을 DB 에 바로 넣는다 */
  const award = async (
    amount: number,
    awardedAt: string,
    values: { type?: ExpSourceType; backfilled?: boolean; revokedAt?: string; userId?: number } = {},
  ): Promise<number> => {
    const sourceId = ++nextSourceId;
    const [row] = await t.db
      .insert(expEvents)
      .values({
        userId: values.userId ?? me,
        sourceType: values.type ?? 'TICKET',
        sourceId,
        title: `대상 ${sourceId}`,
        amount,
        awardedAt: new Date(awardedAt),
        backfilled: values.backfilled ?? false,
        revokedAt: values.revokedAt === undefined ? null : new Date(values.revokedAt),
      })
      .returning({ id: expEvents.id });
    return row.id;
  };
  const stats = async () => {
    const res = await browser.get('/api/player/stats');
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body.data;
  };
  const ack = (level: unknown) => browser.post('/api/player/level-up/ack', { body: { level } });
  const settings = (body: object) => browser.patch('/api/player/settings', { body });
  const ids = (res: { body: { data: Array<{ id: number }> } }) => res.body.data.map((e) => e.id);
  const profileCount = async () => (await t.pool.query('SELECT COUNT(*)::int AS n FROM player_profiles')).rows[0].n;
  const seenLevel = async () =>
    (await t.pool.query('SELECT seen_level FROM player_profiles WHERE user_id = $1', [me])).rows[0].seen_level;

  describe('stats', () => {
    it('기록이 없는 계정은 기본값이다 (프로필 행이 생긴다)', async () => {
      expect(await stats()).toEqual({
        level: 1,
        totalExp: 0,
        expIntoLevel: 0,
        expToNextLevel: 100,
        currentStreak: 0,
        longestStreak: 0,
        completedTicketCount: 0,
        mascotName: '몽이',
        effectsEnabled: true,
        unseenLevelUp: null,
        // 업적, 퀘스트, 장비는 이후 이슈에서 채운다 (응답 모양만 같다)
        title: null,
        equipment: { head: null, face: null, hand: null },
        achievementEarned: 0,
        achievementTotal: 0,
        unseenAchievements: [],
        unseenQuests: [],
      });
      expect(await profileCount()).toBe(1);
    });

    it('회수분은 빼고, 소급분은 EXP 와 완료 수에만 넣는다', async () => {
      await award(50, '2026-12-07T03:00:00Z');
      await award(30, '2026-12-08T03:00:00Z');
      await award(5, '2026-12-10T01:00:00Z', { type: 'SUBTASK' });
      await award(50, '2026-12-09T03:00:00Z', { type: 'MILESTONE' }); // 연속 일수에는 세지 않는다
      await award(20, '2026-12-09T03:00:00Z', { backfilled: true }); // 연속 일수에는 세지 않는다
      await award(20, '2026-12-09T03:00:00Z', { revokedAt: '2026-12-09T04:00:00Z' });

      const body = await stats();

      expect(body).toMatchObject({
        totalExp: 155,
        level: 2,
        expIntoLevel: 55,
        expToNextLevel: 150,
        completedTicketCount: 3, // 50, 30, 소급 20
        currentStreak: 1, // 12/9(수)에 끊겼다
        longestStreak: 2,
      });
    });

    it('연속 일수는 서울 날짜로 센다 (UTC 날짜가 아니다)', async () => {
      // 서울 12/9 23:30 = UTC 12/9 14:30, 서울 12/10 00:30 = UTC 12/9 15:30
      await award(10, '2026-12-09T14:30:00Z');
      await award(10, '2026-12-09T15:30:00Z');
      expect(await stats()).toMatchObject({ currentStreak: 2, longestStreak: 2 });
    });

    it('로그인하지 않으면 401', async () => {
      expect((await app.browser().get('/api/player/stats')).status).toBe(401);
      expect((await app.browser().get('/api/player/activity')).status).toBe(401);
      expect((await app.browser().get('/api/player/exp-events')).status).toBe(401);
    });
  });

  describe('activity', () => {
    it('잔디는 서울 날짜로 묶어 오름차순이고, 이번 주 월요일부터 센다', async () => {
      await award(10, '2026-12-06T14:59:59Z'); // 서울 12/6(일) 23:59 → 지난주
      await award(10, '2026-12-06T15:00:00Z'); // 서울 12/7(월) 00:00
      await award(10, '2026-12-10T01:00:00Z');
      await award(5, '2026-12-10T02:00:00Z', { type: 'SUBTASK' });
      await award(50, '2026-12-08T03:00:00Z', { type: 'MILESTONE' });
      await award(10, '2026-12-08T03:00:00Z', { backfilled: true });
      await award(10, '2026-12-08T03:00:00Z', { revokedAt: '2026-12-08T04:00:00Z' });

      const thisWeek = await browser.get('/api/player/activity?weeks=1');
      expect(thisWeek.body.data).toEqual([
        { date: '2026-12-07', count: 1 },
        { date: '2026-12-10', count: 2 },
      ]);

      const twoWeeks = await browser.get('/api/player/activity?weeks=2');
      expect(twoWeeks.body.data[0]).toEqual({ date: '2026-12-06', count: 1 });
      expect((await browser.get('/api/player/activity')).body.data).toHaveLength(3);
    });

    it('일요일에도 그 주의 월요일부터 센다', async () => {
      app.clock.set(new Date('2026-12-13T03:00:00Z')); // 서울 12/13(일)
      await award(10, '2026-12-06T14:59:59Z'); // 서울 12/6(일) → 지난주
      await award(10, '2026-12-06T15:00:00Z'); // 서울 12/7(월)
      expect((await browser.get('/api/player/activity?weeks=1')).body.data).toEqual([{ date: '2026-12-07', count: 1 }]);
    });
  });

  describe('exp-events', () => {
    it('최근 이력은 회수 시각(없으면 지급 시각) 내림차순이고 소급분은 없다', async () => {
      const old = await award(10, '2026-12-01T00:00:00Z', { revokedAt: '2026-12-09T00:00:00Z' });
      const recent = await award(20, '2026-12-08T00:00:00Z');
      const oldest = await award(50, '2026-12-02T00:00:00Z', { type: 'MILESTONE' });
      await award(30, '2026-12-10T00:00:00Z', { backfilled: true });

      const res = await browser.get('/api/player/exp-events');

      expect(ids(res)).toEqual([old, recent, oldest]);
      expect(res.body.data[0]).toEqual({
        id: old,
        sourceType: 'TICKET',
        sourceId: expect.any(Number),
        title: expect.any(String),
        amount: 10,
        awardedAt: '2026-12-01T00:00:00.000Z',
        revokedAt: '2026-12-09T00:00:00.000Z',
      });
      expect(res.body.data[1].revokedAt).toBeNull();
      expect(ids(await browser.get('/api/player/exp-events?limit=1'))).toEqual([old]);
    });
  });

  describe('레벨업 확인', () => {
    it('ack 는 본 레벨을 올리기만 하고, 현재보다 높으면 400 이다', async () => {
      await award(300, '2026-12-10T00:00:00Z'); // LV3
      expect((await stats()).unseenLevelUp).toEqual({ fromLevel: 1, toLevel: 3 });

      const tooHigh = await ack(4);
      expect(tooHigh.status).toBe(400);
      expect(tooHigh.body.error.code).toBe('INVALID_INPUT');

      expect((await ack(3)).status).toBe(204);
      expect((await stats()).unseenLevelUp).toBeNull();
      expect((await ack(2)).status).toBe(204);
      expect(await seenLevel()).toBe(3);

      // 회수로 레벨이 내려간 뒤에도 본 레벨은 유지되고, 다시 올라도 알리지 않는다
      await t.pool.query('UPDATE exp_events SET revoked_at = NOW()');
      expect((await ack(3)).status).toBe(204);
      await t.pool.query('UPDATE exp_events SET revoked_at = NULL');
      expect((await stats()).unseenLevelUp).toBeNull();
    });

    it('잘못된 요청은 400 INVALID_INPUT', async () => {
      for (const level of [0, -1, 1.5, '3', null]) {
        const res = await ack(level);
        expect(res.status, String(level)).toBe(400);
        expect(res.body.error.code).toBe('INVALID_INPUT');
      }
      expect((await browser.post('/api/player/level-up/ack', { body: {} })).status).toBe(400);
    });
  });

  describe('설정', () => {
    it('보낸 항목만 바꾸고 이름은 앞뒤 공백을 제거한다', async () => {
      const renamed = await settings({ mascotName: '  콩이  ' });
      expect(renamed.status).toBe(200);
      expect(renamed.body.data).toMatchObject({ mascotName: '콩이', effectsEnabled: true });

      await settings({ effectsEnabled: false });
      expect(await stats()).toMatchObject({ mascotName: '콩이', effectsEnabled: false });
    });

    it('생략과 null 은 값을 유지한다', async () => {
      await settings({ mascotName: '콩이', effectsEnabled: false });

      expect((await settings({})).body.data).toMatchObject({ mascotName: '콩이', effectsEnabled: false });
      expect((await settings({ mascotName: null, effectsEnabled: null })).body.data).toMatchObject({
        mascotName: '콩이',
        effectsEnabled: false,
      });
    });

    it('잘못된 요청은 400 INVALID_INPUT', async () => {
      const bad = [
        settings({ mascotName: '   ' }),
        settings({ mascotName: '가'.repeat(21) }),
        settings({ mascotName: '😀'.repeat(11) }), // UTF-16 22
        settings({ effectsEnabled: 'yes' }),
        browser.get('/api/player/activity?weeks=0'),
        browser.get('/api/player/activity?weeks=54'),
        browser.get('/api/player/exp-events?limit=0'),
        browser.get('/api/player/exp-events?limit=51'),
      ];
      for (const res of await Promise.all(bad)) {
        expect(res.status, JSON.stringify(res.body)).toBe(400);
        expect(res.body.error.code).toBe('INVALID_INPUT');
      }
      expect((await settings({ mascotName: '가'.repeat(20) })).status).toBe(200);
      expect((await browser.get('/api/player/activity?weeks=53')).status).toBe(200);
      expect((await browser.get('/api/player/exp-events?limit=50')).status).toBe(200);
    });

    it('정수가 아닌 쿼리는 400 INVALID_TYPE', async () => {
      const res = await browser.get('/api/player/activity?weeks=abc');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_TYPE');
    });

    it('프로필이 없는 계정에 설정 요청이 동시에 와도 모두 성공하고 행은 1개다', async () => {
      const results = await Promise.all(Array.from({ length: 8 }, (_, i) => settings({ mascotName: `이름${i + 1}` })));
      expect(results.map((r) => r.status)).toEqual(Array(8).fill(200));
      expect(await profileCount()).toBe(1);
    });
  });

  describe('계정 분리', () => {
    it('다른 계정의 이력과 설정은 보이지 않는다', async () => {
      await award(300, '2026-12-10T00:00:00Z', { userId: other });
      await app.app.get(PlayerService, { strict: false }).updateSettings(other, { mascotName: '남의것' });

      const body = await stats();
      expect(body).toMatchObject({ totalExp: 0, mascotName: '몽이' });
      expect(ids(await browser.get('/api/player/exp-events'))).toEqual([]);
      expect((await browser.get('/api/player/activity')).body.data).toEqual([]);
      expect((await ack(3)).status).toBe(400);
    });

    it('사용자가 삭제되었으면 401', async () => {
      const service = app.app.get(PlayerService, { strict: false });
      await expect(service.getStats(987_654)).rejects.toMatchObject({ errorCode: { code: 'UNAUTHORIZED' } });
    });
  });
});
