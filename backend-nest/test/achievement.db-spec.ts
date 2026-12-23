import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, type Achievement, type AchievementMetric } from '../src/player/achievement.js';
import { expEvents, users, type ExpSourceType, type TicketPriority } from '../src/db/schema/index.js';
import { PlayerModule } from '../src/player/player.module.js';
import { PlayerService } from '../src/player/player.service.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

/** 서울 2026-12-10(목) 12:00 */
const NOW = new Date('2026-12-10T03:00:00Z');
/** 서울 12/9(수) 12:00 */
const WEDNESDAY = new Date('2026-12-09T03:00:00Z');
/** 서울 12/5(토) 12:00 */
const SATURDAY = new Date('2026-12-05T03:00:00Z');
/** 서울 12/5(토) 01:00 */
const SATURDAY_NIGHT = new Date('2026-12-04T16:00:00Z');

type Body = Record<string, any>;

describe('업적 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  let me: number;
  let other: number;
  let nextSourceId = 0;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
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
  afterEach(reset);
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  async function reset() {
    await clearProjects(t); // 프로젝트, 문서, exp_events
    await t.pool.query('DELETE FROM user_achievements');
    await t.pool.query('DELETE FROM player_profiles');
  }

  // ---------- 도우미 ----------

  const award = async (
    values: {
      amount?: number;
      type?: ExpSourceType;
      awardedAt?: Date;
      backfilled?: boolean;
      priority?: TicketPriority;
      onTime?: boolean;
      revoked?: boolean;
      userId?: number;
    } = {},
  ) => {
    const sourceId = ++nextSourceId;
    await t.db.insert(expEvents).values({
      userId: values.userId ?? me,
      sourceType: values.type ?? 'TICKET',
      sourceId,
      title: `대상 ${sourceId}`,
      amount: values.amount ?? 1,
      awardedAt: values.awardedAt ?? WEDNESDAY,
      backfilled: values.backfilled ?? false,
      priority: values.priority ?? null,
      onTime: values.onTime ?? false,
      revokedAt: values.revoked ? NOW : null,
    });
  };

  /** 기준별로 [from, to) 번째 기록을 만든다 */
  const seedMetric = async (metric: AchievementMetric, from: number, to: number, userId = me) => {
    for (let i = from; i < to; i++) {
      switch (metric) {
        case 'TICKET':
          await award({ userId });
          break;
        case 'STREAK':
          await award({ userId, awardedAt: new Date(WEDNESDAY.getTime() - i * 86_400_000) });
          break;
        case 'MILESTONE':
          await award({ userId, type: 'MILESTONE' });
          break;
        case 'ON_TIME':
          await award({ userId, onTime: true });
          break;
        case 'URGENT':
          await award({ userId, priority: 'URGENT' });
          break;
        case 'PROJECT':
          await seed.project({ status: 'COMPLETED' });
          break;
        case 'DOCUMENT':
          await seed.document((await seed.project({ status: 'ACTIVE' })).id);
          break;
        case 'WEEKEND':
          await award({ userId, awardedAt: SATURDAY });
          break;
        case 'NIGHT':
          await award({ userId, awardedAt: SATURDAY_NIGHT });
          break;
      }
    }
  };

  const stats = async (): Promise<Body> => {
    const res = await browser.get('/api/player/stats');
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body.data;
  };
  const achievements = async (): Promise<Record<string, Body>> => {
    const res = await browser.get('/api/player/achievements');
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return Object.fromEntries((res.body.data as Body[]).map((a) => [a.code, a]));
  };
  const earnedAt = async (achievement: Achievement) => (await achievements())[achievement.code].earnedAt;
  const unseenCodes = (body: Body): string[] => body.unseenAchievements.map((a: Body) => a.code);
  const progress = (all: Record<string, Body>, code: string) => all[code].progress.current;
  const equip = (body: object) => browser.put('/api/player/equipment', { body });
  const ack = (body: object) => browser.post('/api/player/achievements/ack', { body });
  const count = async (sql: string) => (await t.pool.query(sql)).rows[0].n as number;
  const recentTypes = async (): Promise<string[]> =>
    (await browser.get('/api/player/exp-events?limit=50')).body.data.map((e: Body) => e.sourceType);

  // ---------- 조건 ----------

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/player/achievements')).status).toBe(401);
  });

  it('모든 업적은 target - 1 에서는 미획득이고 target 에서 획득해 알림이 된다', async () => {
    for (const achievement of ACHIEVEMENTS) {
      await reset();
      await seedMetric(achievement.metric, 0, achievement.target - 1);
      expect(await earnedAt(achievement), `${achievement.code} target - 1`).toBeNull();

      await seedMetric(achievement.metric, achievement.target - 1, achievement.target);
      expect(await earnedAt(achievement), `${achievement.code} target`).not.toBeNull();
      expect(unseenCodes(await stats()), `${achievement.code} 알림`).toContain(achievement.code);
    }
  });

  it('소급분, 서브태스크, 회수분은 해당 항목에서 세지 않는다', async () => {
    // 토요일 새벽 1시에 기한 내 완료한 것처럼 보이는 소급분
    await award({ awardedAt: SATURDAY_NIGHT, backfilled: true, onTime: true, priority: 'URGENT' });
    await award({ type: 'SUBTASK', onTime: true });
    await award({ priority: 'URGENT', revoked: true });

    const all = await achievements();

    expect(progress(all, 'WORKER')).toBe(1); // 티켓: 소급분만
    expect(progress(all, 'URGENT_10')).toBe(1);
    expect(progress(all, 'ON_TIME_20')).toBe(1); // 서브태스크만
    expect(all.NIGHT_OWL.earnedAt).toBeNull();
    expect(await count("SELECT COUNT(*)::int AS n FROM user_achievements WHERE code = 'WEEKEND_10'")).toBe(0);
  });

  it('심야는 서울 05:00 전까지다', async () => {
    await award({ awardedAt: new Date('2026-12-08T20:00:00Z') }); // 서울 12/9 05:00
    expect(await earnedAt(ACHIEVEMENTS.find((a) => a.code === 'NIGHT_OWL')!)).toBeNull();

    await award({ awardedAt: new Date('2026-12-08T19:59:59Z') }); // 서울 12/9 04:59:59
    expect(await earnedAt(ACHIEVEMENTS.find((a) => a.code === 'NIGHT_OWL')!)).not.toBeNull();
  });

  it('프로젝트와 문서는 삭제한 것, 삭제된 프로젝트의 것을 빼고 센다', async () => {
    const active = await seed.project({ status: 'ACTIVE' });
    await seed.project({ status: 'COMPLETED' });
    await seed.project({ status: 'COMPLETED', deletedAt: new Date() });
    const deletedProject = await seed.project({ status: 'ACTIVE', deletedAt: new Date() });
    await seed.document(active.id);
    await seed.document(active.id, { deletedAt: new Date() });
    await seed.document(deletedProject.id);

    const all = await achievements();

    expect(progress(all, 'PROJECT_3')).toBe(1);
    expect(progress(all, 'DOCUMENT_10')).toBe(1);
  });

  // ---------- 유지, 중복, 동시성 ----------

  it('획득한 업적과 보상 EXP 는 취소해도 유지하고 다시 지급하지 않는다', async () => {
    await award({ amount: 50, type: 'MILESTONE' });
    await stats();
    await stats();

    await t.pool.query("UPDATE exp_events SET revoked_at = NOW() WHERE source_type <> 'ACHIEVEMENT'");

    expect((await stats()).totalExp).toBe(100);
    const first = (await achievements()).MILESTONE_1;
    expect(first.earnedAt).not.toBeNull();
    expect(first.progress).toEqual({ current: 1, target: 1 });
    expect(await count('SELECT COUNT(*)::int AS n FROM user_achievements')).toBe(1);
    expect(await count("SELECT COUNT(*)::int AS n FROM exp_events WHERE source_type = 'ACHIEVEMENT'")).toBe(1);
  });

  it('동시에 20건을 조회해도 모두 성공하고 한 번만 지급한다', async () => {
    // 프로필이 이미 있어야 첫 요청의 프로필 INSERT 가 나머지를 직렬화해 주지 않는다
    await stats();
    await award({ amount: 50, type: 'MILESTONE' });

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => browser.get(i % 2 === 0 ? '/api/player/stats' : '/api/player/achievements')),
    );

    expect(results.map((r) => r.status)).toEqual(Array(20).fill(200));
    expect(await count('SELECT COUNT(*)::int AS n FROM user_achievements')).toBe(1);
    expect(await count("SELECT COUNT(*)::int AS n FROM exp_events WHERE source_type = 'ACHIEVEMENT'")).toBe(1);
  });

  it('판정은 계정 잠금을 기다린다 (쓸 것이 없어도 같은 계정의 다른 트랜잭션이 끝날 때까지 읽지 않는다)', async () => {
    await stats(); // 프로필이 있고 첫 판정이 끝나, 이후 요청은 아무것도 쓰지 않는다
    const client = await t.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [me]);
      let settled = false;
      const pending = browser.get('/api/player/stats').then((res) => {
        settled = true;
        return res;
      });
      await new Promise((resolve) => setTimeout(resolve, 300));
      const settledWhileLocked = settled;
      // 단언이 실패해도 잠금이 남아 다음 테스트를 막지 않도록 먼저 놓는다
      await client.query('ROLLBACK');
      expect((await pending).status).toBe(200);
      expect(settledWhileLocked).toBe(false);
    } finally {
      client.release();
    }
  });

  it('stats 는 쿼리를 6번 넘지 않는다', async () => {
    await award({ type: 'MILESTONE' });
    await stats(); // 첫 판정

    const spy = vi.spyOn(pg.Client.prototype, 'query');
    try {
      await stats();
      const statements = spy.mock.calls
        .map(([sql]) => String(typeof sql === 'string' ? sql : (sql as { text: string }).text))
        // 세션 확인은 인증(가드)이 하는 일이라 센 대상이 아니다 (기존 서버는 세션이 메모리에 있었다)
        .filter((sql) => !/^(BEGIN|COMMIT|ROLLBACK)/i.test(sql) && !/"sessions"/.test(sql));
      expect(statements.length, statements.join('\n')).toBeLessThanOrEqual(6);
    } finally {
      spy.mockRestore();
    }
  });

  // ---------- 첫 판정 ----------

  it('첫 판정은 알림 없이 지급하고, 보상 EXP 는 누적에만 넣는다. 이후 획득은 알린다', async () => {
    await award({ amount: 50, type: 'MILESTONE' }); // LV1. 보상 100 을 더하면 LV2

    const first = await stats();
    expect(first).toMatchObject({ totalExp: 150, level: 2, unseenLevelUp: null, achievementEarned: 1 });
    expect(unseenCodes(first)).toEqual([]);
    expect(await recentTypes()).toEqual(['MILESTONE']);

    await seedMetric('STREAK', 0, 14);
    const second = await stats();
    expect(unseenCodes(second)).toEqual(['FIRST_STEP', 'WORKER', 'STREAK_5', 'STREAK_14']);
    expect(second.unseenLevelUp).not.toBeNull();
    expect((await recentTypes()).filter((type) => type === 'ACHIEVEMENT')).toHaveLength(2); // 일꾼 50, 타오르는 불 150
    // 보상 EXP 는 연속 일수와 완료 수에 넣지 않는다
    expect(second).toMatchObject({ longestStreak: 14, completedTicketCount: 14 });
  });

  it('첫 판정 전에 안 본 레벨업이 있으면 그대로 알리고 도착 레벨에 보상을 반영한다', async () => {
    await award({ amount: 200, type: 'MILESTONE' }); // LV2. 보상을 더하면 LV3

    expect((await stats()).unseenLevelUp).toEqual({ fromLevel: 1, toLevel: 3 });
  });

  // ---------- 도감 ----------

  it('도감은 선언 순서이고, 숨김 업적은 획득 전까지 가린다', async () => {
    const res = await browser.get('/api/player/achievements');
    const byCode = Object.fromEntries((res.body.data as Body[]).map((a) => [a.code, a]));

    expect(res.body.data.map((a: Body) => a.code)).toEqual(ACHIEVEMENTS.map((a) => a.code));
    expect(byCode.NIGHT_OWL).toEqual({
      code: 'NIGHT_OWL',
      name: '???',
      description: '숨겨진 업적',
      hidden: true,
      earnedAt: null,
      progress: null,
      reward: null,
    });
    expect(byCode.HUNDRED.reward).toEqual({ type: 'ITEM', itemCode: 'GLASSES', name: '안경' });
    expect(byCode.WORKER.reward).toEqual({ type: 'EXP', amount: 50 });
    expect(byCode.FIRST_STEP).toMatchObject({ name: '첫 발걸음', hidden: false, progress: { current: 0, target: 1 } });

    await award({ awardedAt: SATURDAY_NIGHT });
    const earned = (await achievements()).NIGHT_OWL;
    expect(earned.name).toBe('올빼미');
    expect(earned.reward).toEqual({ type: 'TITLE', name: '올빼미' });
  });

  it('진행률은 목표를 넘지 않는다', async () => {
    await seedMetric('TICKET', 0, 3);
    const all = await achievements();
    expect(all.WORKER.progress).toEqual({ current: 3, target: 10 });
    expect(all.FIRST_STEP.progress).toEqual({ current: 1, target: 1 });
  });

  // ---------- 착용, 확인 ----------

  it('획득한 칭호와 아이템을 착용하고, null 로 해제한다', async () => {
    await seedMetric('URGENT', 0, 10); // 칭호(FIRST_STEP), 검
    await stats();

    const equipped = await equip({ titleCode: 'FIRST_STEP', head: null, face: null, hand: 'SWORD' });
    expect(equipped.status, JSON.stringify(equipped.body)).toBe(200);
    expect(equipped.body.data.title).toEqual({ code: 'FIRST_STEP', name: '초보 모험가' });
    expect((await stats()).equipment.hand).toBe('SWORD');

    const released = await equip({ titleCode: null, head: null, face: null, hand: null });
    expect(released.body.data.title).toBeNull();
    expect(released.body.data.equipment.hand).toBeNull();
  });

  it('생략한 항목은 해제된다 (전체 교체)', async () => {
    await seedMetric('URGENT', 0, 10);
    await stats();
    await equip({ titleCode: 'FIRST_STEP', hand: 'SWORD' });

    const res = await equip({});

    expect(res.body.data).toMatchObject({ title: null, equipment: { head: null, face: null, hand: null } });
  });

  it('미획득, 부위 불일치, 칭호가 아닌 code 는 400 이고 착용은 바뀌지 않는다', async () => {
    await seedMetric('URGENT', 0, 10);
    await stats();
    await equip({ hand: 'SWORD' });

    const invalid = [
      { hand: 'STAFF' }, // 미획득 아이템
      { head: 'SWORD' }, // 부위 불일치
      { titleCode: 'NIGHT_OWL' }, // 미획득 칭호
      { titleCode: 'URGENT_10' }, // 획득했지만 칭호가 아닌 업적
      { titleCode: 'NOPE' },
      { hand: 'CROWN' },
    ];
    for (const body of invalid) {
      const res = await equip(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.error.code).toBe('INVALID_INPUT');
    }
    expect((await stats()).equipment.hand).toBe('SWORD');
  });

  it('ack 는 보낸 업적만 확인하고, 모르는 code 와 빈 배열도 204 다', async () => {
    await stats(); // 첫 판정
    await seedMetric('TICKET', 0, 10);
    expect(unseenCodes(await stats())).toEqual(['FIRST_STEP', 'WORKER']);

    expect((await ack({ codes: [] })).status).toBe(204);
    expect((await ack({ codes: ['FIRST_STEP', 'NIGHT_OWL', 'NOPE'] })).status).toBe(204);
    expect((await ack({ codes: ['FIRST_STEP'] })).status).toBe(204);

    expect(unseenCodes(await stats())).toEqual(['WORKER']);
    expect((await ack({})).status).toBe(400);
  });

  it('업적, 착용, 알림 확인은 계정별이다', async () => {
    const service = app.app.get(PlayerService, { strict: false });
    await service.getStats(other);
    await seedMetric('URGENT', 0, 10, other);
    await service.getStats(other);

    expect((await stats()).achievementEarned).toBe(0);
    expect((await equip({ hand: 'SWORD' })).status).toBe(400);
    expect((await ack({ codes: ['FIRST_STEP'] })).status).toBe(204);
    expect(unseenCodes(await service.getStats(other))).toContain('FIRST_STEP');
  });
});
