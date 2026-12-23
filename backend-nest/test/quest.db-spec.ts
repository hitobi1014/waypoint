import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { expEvents, users, type ExpSourceType, type TicketPriority } from '../src/db/schema/index.js';
import { PlayerModule } from '../src/player/player.module.js';
import { PlayerService } from '../src/player/player.service.js';
import {
  ACTIVE_3_DAYS,
  DOCUMENT_1,
  HIGH_2,
  ON_TIME_3,
  QUESTS,
  SUBTASK_5,
  TICKET_5,
  type Quest,
} from '../src/player/quest.js';
import { questsOf, weekFrom } from '../src/player/quest-week.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

/** 서울 2026-12-10(목) 12:00. 이번 주는 12/7(월) 시작이고 퀘스트는 TICKET_5, HIGH_2, ON_TIME_3 */
const NOW = new Date('2026-12-10T03:00:00Z');
/** 서울 12/2(수) 12:00 (지난주) */
const LAST_WEEK = new Date('2026-12-02T03:00:00Z');
const LAUNCHED = '2026-01-01T00:00:00Z';
const DAY = 86_400_000;

type Body = Record<string, any>;

describe('주간 퀘스트 API', () => {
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
  beforeEach(async () => {
    app.clock.set(NOW);
    browser = await loginAsTester(app); // 앞 테스트가 시계를 옮겼을 수 있다
    await setLaunch(LAUNCHED);
  });
  afterEach(reset);
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  async function reset() {
    await clearProjects(t); // 프로젝트, 문서, exp_events
    await t.pool.query('DELETE FROM user_quests');
    await t.pool.query('DELETE FROM user_achievements');
    await t.pool.query('DELETE FROM player_profiles');
  }

  /** 출시 기록을 바꾼다. null 이면 기록이 없는 상태 */
  async function setLaunch(launchedAt: string | null) {
    await t.pool.query('DELETE FROM feature_launches');
    if (launchedAt) {
      await t.pool.query("INSERT INTO feature_launches (feature, launched_at) VALUES ('WEEKLY_QUEST', $1)", [
        launchedAt,
      ]);
    }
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
    const sourceId = 1000 + ++nextSourceId;
    await t.db.insert(expEvents).values({
      userId: values.userId ?? me,
      sourceType: values.type ?? 'TICKET',
      sourceId,
      title: '대상',
      amount: values.amount ?? 1,
      awardedAt: values.awardedAt ?? new Date(NOW.getTime() - 60_000),
      backfilled: values.backfilled ?? false,
      priority: values.priority ?? null,
      onTime: values.onTime ?? false,
      revokedAt: values.revoked ? NOW : null,
    });
  };
  const repeat = async (n: number, fn: (i: number) => Promise<void>) => {
    for (let i = 0; i < n; i++) await fn(i);
  };
  const document = async (projectId: number, createdAt: Date, deleted = false) =>
    seed.document(projectId, { createdAt, ...(deleted ? { deletedAt: new Date() } : {}) });

  /** 퀘스트별로 [from, to) 번째 기록을 만든다 */
  const seedQuest = async (quest: Quest, from: number, to: number, monday: Date) => {
    for (let i = from; i < to; i++) {
      switch (quest.code) {
        case TICKET_5.code:
          await award({ awardedAt: monday });
          break;
        case ACTIVE_3_DAYS.code:
          await award({ awardedAt: new Date(monday.getTime() + i * DAY) });
          break;
        case HIGH_2.code:
          await award({ awardedAt: monday, priority: i === 0 ? 'HIGH' : 'URGENT' });
          break;
        case ON_TIME_3.code:
          await award({ awardedAt: monday, onTime: true });
          break;
        case SUBTASK_5.code:
          await award({ awardedAt: monday, type: 'SUBTASK' });
          break;
        case DOCUMENT_1.code:
          await document((await seed.project()).id, monday);
          break;
      }
    }
  };

  const as = (userId: number) => (userId === me ? browser : undefined);
  const get = async (path: string): Promise<any> => {
    const res = await browser.get(path);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body.data;
  };
  const stats = () => get('/api/player/stats');
  const quests = () => get('/api/player/quests');
  const questOf = async (quest: Quest): Promise<Body> =>
    (await quests()).quests.find((q: Body) => q.code === quest.code);
  const current = async (quest: Quest) => (await questOf(quest)).progress.current;
  const unseen = (body: Body): Body[] => body.unseenQuests;
  const ack = (body: object) => browser.post('/api/player/quests/ack', { body });
  const count = async (sql: string) => (await t.pool.query(sql)).rows[0].n as number;
  const weekStarts = async () =>
    (await t.pool.query("SELECT to_char(week_start, 'YYYY-MM-DD') AS d FROM user_quests ORDER BY week_start")).rows.map(
      (row) => row.d as string,
    );
  const otherStats = () => app.app.get(PlayerService, { strict: false }).getStats(other);

  // ---------- 조건 ----------

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/player/quests')).status).toBe(401);
    expect((await app.browser().get('/api/player/weekly')).status).toBe(401);
  });

  it('모든 퀘스트는 target - 1 에서는 미달성이고 target 에서 달성해 EXP 를 받는다', async () => {
    for (const quest of QUESTS) {
      await reset();
      // 이 퀘스트가 나오는 주의 목요일로 이동
      const week = ['2026-12-07', '2026-11-30', '2026-12-14']
        .map((start) => ({ start }))
        .find((w) => questsOf(w).includes(quest))!;
      const monday = new Date(weekFrom(week).getTime() + 12 * 3_600_000);
      app.clock.set(new Date(monday.getTime() + 3 * DAY));
      browser = await loginAsTester(app); // 시계를 멀리 옮겼으니 세션을 다시 만든다

      await seedQuest(quest, 0, quest.target - 1, monday);
      const before = await questOf(quest);
      expect(before.completedAt, `${quest.code} target - 1`).toBeNull();
      expect(before.progress.current, quest.code).toBe(quest.target - 1);

      await seedQuest(quest, quest.target - 1, quest.target, monday);
      expect((await questOf(quest)).completedAt, `${quest.code} target`).not.toBeNull();
      expect(
        await count(
          `SELECT COUNT(*)::int AS n FROM exp_events WHERE source_type = 'QUEST' AND title = '${quest.displayName}'`,
        ),
      ).toBe(1);
    }
  });

  it('취소분, 소급분, 다른 주, 서브태스크는 티켓 퀘스트에서 세지 않는다', async () => {
    await award({ revoked: true, priority: 'HIGH', onTime: true });
    await award({ backfilled: true, priority: 'HIGH', onTime: true });
    await award({ awardedAt: new Date('2026-12-06T14:59:59Z'), priority: 'HIGH' }); // 서울 12/6(일)
    await award({ type: 'SUBTASK' });
    await award({ priority: 'MEDIUM' });

    expect(await current(TICKET_5)).toBe(1);
    expect(await current(HIGH_2)).toBe(0);
    expect(await current(ON_TIME_3)).toBe(0);
  });

  it('문서는 그 주에 만든 것만, 삭제하지 않은 것만 센다', async () => {
    const project = (await seed.project()).id;
    await document(project, new Date('2026-11-20T03:00:00Z')); // 두 주 전
    await document(project, new Date('2026-12-01T03:00:00Z'), true);

    await quests();
    expect(await count('SELECT COUNT(*)::int AS n FROM user_quests')).toBe(0);

    await document(project, new Date('2026-12-01T03:00:00Z')); // 지난주
    await quests();
    expect(await count("SELECT COUNT(*)::int AS n FROM user_quests WHERE code = 'DOCUMENT_1'")).toBe(1);
  });

  it('삭제된 프로젝트의 문서는 세지 않는다', async () => {
    const project = await seed.project({ deletedAt: new Date() });
    await document(project.id, new Date('2026-12-01T03:00:00Z'));

    await quests();

    expect(await count('SELECT COUNT(*)::int AS n FROM user_quests')).toBe(0);
  });

  // ---------- 판정하는 주 ----------

  it('지난주에 채운 퀘스트는 이번 주에 조회해도 지급하고, 두 주 전은 지급하지 않는다', async () => {
    await repeat(5, () => award({ awardedAt: LAST_WEEK }));
    await repeat(5, () => award({ awardedAt: new Date(LAST_WEEK.getTime() - 7 * DAY) }));

    const body = await stats();

    expect(unseen(body).map((q) => q.name)).toEqual(['티켓 5개 완료']);
    expect(await weekStarts()).toEqual(['2026-11-30']);
  });

  it('출시한 주보다 앞선 주는 지급하지 않고, 출시한 주는 이미 한 완료도 센다', async () => {
    await setLaunch('2026-12-09T03:00:00Z'); // 이번 주 수요일 출시
    await repeat(5, () => award({ awardedAt: LAST_WEEK }));
    await repeat(5, () => award({ awardedAt: new Date('2026-12-07T03:00:00Z') })); // 출시 전인 월요일

    await stats();

    expect(await weekStarts()).toEqual(['2026-12-07']);
  });

  it('출시 기록이 없으면 진행률만 보여주고 지급하지 않는다', async () => {
    await setLaunch(null);
    await repeat(5, () => award());

    const ticket = await questOf(TICKET_5);

    expect(ticket.progress).toEqual({ current: 5, target: 5 });
    expect(ticket.completedAt).toBeNull();
    expect(await count('SELECT COUNT(*)::int AS n FROM user_quests')).toBe(0);
  });

  // ---------- 유지, 중복, 동시성 ----------

  it('달성 후 완료를 취소해도 유지하고 다시 지급하지 않는다', async () => {
    await repeat(5, () => award());
    await stats();
    await stats();

    await t.pool.query("UPDATE exp_events SET revoked_at = NOW() WHERE source_type = 'TICKET'");

    const ticket = await questOf(TICKET_5);
    expect(ticket.completedAt).not.toBeNull();
    expect(ticket.progress).toEqual({ current: 5, target: 5 });
    expect(await count('SELECT COUNT(*)::int AS n FROM user_quests')).toBe(1);
    expect(await count("SELECT COUNT(*)::int AS n FROM exp_events WHERE source_type = 'QUEST'")).toBe(1);
  });

  it('동시에 20건을 조회해도 모두 성공하고 한 번만 지급한다', async () => {
    await stats(); // 프로필이 있어야 첫 요청의 프로필 INSERT 가 나머지를 직렬화해 주지 않는다
    await repeat(5, () => award());

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => browser.get(i % 2 === 0 ? '/api/player/stats' : '/api/player/quests')),
    );

    expect(results.map((r) => r.status)).toEqual(Array(20).fill(200));
    expect(await count('SELECT COUNT(*)::int AS n FROM user_quests')).toBe(1);
    expect(await count("SELECT COUNT(*)::int AS n FROM exp_events WHERE source_type = 'QUEST'")).toBe(1);
  });

  it('판정은 계정 잠금을 기다린다 (쓸 것이 없어도 같은 계정의 다른 트랜잭션이 끝날 때까지 읽지 않는다)', async () => {
    await stats();
    const client = await t.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [me]);
      let settled = false;
      const pending = browser.get('/api/player/quests').then((res) => {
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

  it('stats 는 쿼리를 9번 넘지 않는다', async () => {
    await repeat(5, () => award());
    await stats(); // 첫 판정

    const spy = vi.spyOn(pg.Client.prototype, 'query');
    try {
      await stats();
      const statements = spy.mock.calls
        .map(([sql]) => String(typeof sql === 'string' ? sql : (sql as { text: string }).text))
        // 세션 확인은 인증(가드)이 하는 일이라 센 대상이 아니다
        .filter((sql) => !/^(BEGIN|COMMIT|ROLLBACK)/i.test(sql) && !/"sessions"/.test(sql));
      expect(statements.length, statements.join('\n')).toBeLessThanOrEqual(9);
    } finally {
      spy.mockRestore();
    }
  });

  // ---------- stats, 알림 ----------

  it('퀘스트 EXP 는 레벨업 알림에 반영되고, 완료 수·연속·업적에는 들어가지 않는다', async () => {
    await repeat(5, () => award({ amount: 12 })); // 60 + 퀘스트 50 = 110 (LV2)

    const body = await stats();

    expect(body.totalExp).toBe(110);
    expect(body.unseenLevelUp.toLevel).toBe(2);
    expect(body.completedTicketCount).toBe(5);
    expect(body.longestStreak).toBe(1);
    expect(body.achievementEarned).toBe(1); // 첫 발걸음
    expect(body.unseenQuests[0].rewardExp).toBe(50);
  });

  it('quests 를 먼저 조회해 업적 첫 판정이 늦어져도 퀘스트의 레벨업 알림은 남는다', async () => {
    await repeat(5, () => award({ amount: 12 }));

    await quests();

    expect((await stats()).unseenLevelUp.toLevel).toBe(2);
  });

  it('ack 는 내 기록만 확인하고, 남의 id 와 빈 배열도 204 다', async () => {
    await repeat(5, () => award());
    await repeat(5, () => award({ userId: other }));
    const mine = (await stats()).unseenQuests[0].id;
    const theirs = (await otherStats()).unseenQuests[0].id;

    expect((await ack({ ids: [] })).status).toBe(204);
    expect((await ack({ ids: [theirs, 999999] })).status).toBe(204);
    expect(unseen(await stats())).toHaveLength(1);
    expect((await ack({ ids: [mine] })).status).toBe(204);
    expect((await ack({ ids: [mine] })).status).toBe(204);

    expect(unseen(await stats())).toHaveLength(0);
    expect(unseen(await otherStats())).toHaveLength(1);
    expect((await ack({})).status).toBe(400);
  });

  // ---------- 조회 ----------

  it('이번 주 퀘스트는 월~일 날짜와 고정 퀘스트가 먼저인 3개다', async () => {
    const body = await quests();

    expect(body.weekStart).toBe('2026-12-07');
    expect(body.weekEnd).toBe('2026-12-13');
    expect(body.quests.map((q: Body) => q.code)).toEqual(['TICKET_5', 'HIGH_2', 'ON_TIME_3']);
    expect(body.quests[0]).toEqual({
      code: 'TICKET_5',
      name: '티켓 5개 완료',
      rewardExp: 50,
      progress: { current: 0, target: 5 },
      completedAt: null,
    });
  });

  it('주간 기록은 최신 주부터 빈 주를 0으로 채우고, 퀘스트 EXP 는 그 퀘스트의 주에 더한다', async () => {
    await repeat(5, () => award({ amount: 10, awardedAt: LAST_WEEK }));
    await award({ amount: 6, type: 'SUBTASK' });
    await award({ amount: 100, type: 'ACHIEVEMENT' });
    await award({ amount: 70, backfilled: true });
    await award({ amount: 70, revoked: true });
    await stats(); // 지난주 TICKET_5 를 이번 주에 지급

    const records: Body[] = await get('/api/player/weekly');

    expect(records.map((r) => r.weekStart)).toEqual(['2026-12-07', '2026-11-30', '2026-11-23', '2026-11-16']);
    expect(records.map((r) => r.earnedExp)).toEqual([106, 100, 0, 0]); // 지난주 50 + 퀘스트 50
    expect(records.map((r) => r.completedTicketCount)).toEqual([0, 5, 0, 0]);
    expect(records.map((r) => r.activeDays)).toEqual([1, 1, 0, 0]);
    expect(records.map((r) => r.completedQuestCount)).toEqual([0, 1, 0, 0]);
    expect(records[0].weekEnd).toBe('2026-12-13');
    // 범위 밖 주의 퀘스트 EXP 가 이번 주로 넘어오지 않는다
    expect((await get('/api/player/weekly?weeks=1'))[0].earnedExp).toBe(106);
    expect(await get('/api/player/weekly?weeks=12')).toHaveLength(12);
  });

  it('weeks 범위를 벗어나면 400', async () => {
    for (const weeks of ['0', '13']) {
      const res = await browser.get(`/api/player/weekly?weeks=${weeks}`);
      expect(res.status, weeks).toBe(400);
      expect(res.body.error.code).toBe('INVALID_INPUT');
    }
    expect((await browser.get('/api/player/weekly?weeks=x')).status).toBe(400);
  });

  it('다른 계정의 완료는 내 퀘스트와 주간 기록에 없다', async () => {
    await repeat(5, () => award({ userId: other }));
    await otherStats();

    expect(await current(TICKET_5)).toBe(0);
    expect(unseen(await stats())).toHaveLength(0);
    const [thisWeek] = await get('/api/player/weekly');
    expect(thisWeek.earnedExp).toBe(0);
    expect(thisWeek.completedQuestCount).toBe(0);
    expect(as(me)).toBe(browser);
  });
});
