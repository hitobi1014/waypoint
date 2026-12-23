import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { expEvents, users } from '../src/db/schema/index.js';
import { PlayerModule } from '../src/player/player.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { TicketModule } from '../src/ticket/ticket.module.js';
import { LabelModule } from '../src/label/label.module.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { migrationFiles } from './support/migrations.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

const sqlOf = (version: number): string =>
  readFileSync(migrationFiles().find((f) => f.version === version)!.path, 'utf8');

/** 기존 데이터에 적용하는 소급 마이그레이션(V12, V14)을 이미 만들어진 스키마 위에서 다시 실행해 검증한다 */
describe('EXP 소급 마이그레이션', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  let projectId: number;
  let tester: number;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [
      ProjectModule,
      MilestoneModule,
      LabelModule,
      TicketModule,
      PlayerModule,
    ]);
    browser = await loginAsTester(app);
    [{ id: tester }] = await t.db.select({ id: users.id }).from(users);
  });
  beforeEach(async () => {
    projectId = (await seed.project()).id;
  });
  afterEach(async () => {
    await clearProjects(t);
    await t.pool.query('DELETE FROM player_profiles');
    await t.pool.query("DELETE FROM users WHERE provider = 'GITHUB'");
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const backfill = () => t.pool.query(sqlOf(12));
  const githubUser = async (githubId: number): Promise<number> => {
    const [row] = await t.db
      .insert(users)
      .values({ provider: 'GITHUB', githubId, username: `u${githubId}` })
      .returning({ id: users.id });
    return row.id;
  };
  const doneTicket = async (
    title: string,
    values: { priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; parentTicketId?: number; projectId?: number } = {},
  ) => (await seed.ticket(values.projectId ?? projectId, { title, status: 'DONE', ...values })).id;
  const events = () => t.db.select().from(expEvents);

  it('DONE 티켓, 서브태스크에 첫 GitHub 계정의 기본 EXP 를 주고, 삭제된 프로젝트와 미완료는 뺀다', async () => {
    // 테스트 계정(id 가 더 작다)이 있어도 GitHub 계정이 우선이다
    const owner = await githubUser(1);
    await githubUser(2);
    const urgent = await doneTicket('긴급', { priority: 'URGENT' });
    const low = await doneTicket('낮음', { priority: 'LOW' });
    const parent = (await seed.ticket(projectId, { title: '미완료', status: 'IN_PROGRESS' })).id;
    const sub = await doneTicket('서브', { priority: 'URGENT', parentTicketId: parent });
    const deletedProject = (await seed.project({ deletedAt: new Date() })).id;
    await doneTicket('삭제된 프로젝트', { projectId: deletedProject });

    await backfill();

    const rows = await events();
    expect(Object.fromEntries(rows.map((e) => [e.sourceId, e.amount]))).toEqual({ [urgent]: 50, [low]: 10, [sub]: 5 });
    expect(rows.find((e) => e.sourceId === sub)!.sourceType).toBe('SUBTASK');
    expect(rows.every((e) => e.backfilled && e.userId === owner && e.revokedAt === null)).toBe(true);
  });

  it('GitHub 계정이 없으면 첫 계정에 준다', async () => {
    await doneTicket('완료');
    await backfill();
    expect((await events()).map((e) => e.userId)).toEqual([tester]);
  });

  it('누적과 완료 수에는 넣고 연속, 잔디, 최근 이력에는 빼며, 레벨업 알림이 없다', async () => {
    for (let i = 0; i < 5; i++) await doneTicket(`t${i}`, { priority: 'URGENT' }); // 250 = LV3 경계

    await backfill();

    const stats = (await browser.get('/api/player/stats')).body.data;
    expect(stats).toMatchObject({
      totalExp: 250,
      level: 3,
      completedTicketCount: 5,
      currentStreak: 0,
      longestStreak: 0,
      unseenLevelUp: null,
    });
    expect((await browser.get('/api/player/activity?weeks=53')).body.data).toEqual([]);
    expect((await browser.get('/api/player/exp-events?limit=50')).body.data).toEqual([]);
  });

  it('두 번 실행해도 중복이 없다', async () => {
    await doneTicket('완료');

    await backfill();
    await backfill();

    expect(await events()).toHaveLength(1);
    expect((await t.pool.query('SELECT COUNT(*)::int AS n FROM player_profiles')).rows[0].n).toBe(1);
  });

  it('소급한 티켓을 껐다 켜도 소급분으로 남아 연속 일수에 들어가지 않는다', async () => {
    const id = await doneTicket('완료');
    await backfill();

    expect((await browser.patch(`/api/tickets/${id}/status`, { body: { status: 'TODO' } })).status).toBe(204);
    expect((await browser.patch(`/api/tickets/${id}/status`, { body: { status: 'DONE' } })).status).toBe(204);

    const stats = (await browser.get('/api/player/stats')).body.data;
    expect(stats).toMatchObject({ totalExp: 20, currentStreak: 0 });
    expect(await events()).toHaveLength(1);
    expect((await events())[0].backfilled).toBe(true);
  });

  it('V14 는 기존 이력의 우선순위와 기한 내 여부를 지급액에서 채운다', async () => {
    let sourceId = 0;
    const old = async (sourceType: 'TICKET' | 'SUBTASK' | 'MILESTONE', amount: number, backfilled = false) => {
      const [row] = await t.db
        .insert(expEvents)
        .values({
          userId: tester,
          sourceType,
          sourceId: ++sourceId,
          title: 't',
          amount,
          awardedAt: new Date('2026-12-01T00:00:00Z'),
          backfilled,
        })
        .returning({ id: expEvents.id });
      return row.id;
    };
    const tickets: number[] = [];
    for (const amount of [10, 12, 20, 24, 30, 36, 50, 60]) tickets.push(await old('TICKET', amount));
    const subtask = await old('SUBTASK', 5);
    const onTimeSubtask = await old('SUBTASK', 6);
    const backfilled = await old('TICKET', 50, true);
    const milestone = await old('MILESTONE', 50);

    await t.pool.query(sqlOf(14));

    const byId = new Map((await events()).map((e) => [e.id, e]));
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].flatMap((p) => [p, p]);
    expect(tickets.map((id) => byId.get(id)!.priority)).toEqual(priorities);
    expect(tickets.map((id) => byId.get(id)!.onTime)).toEqual(Array.from({ length: 8 }, (_, i) => i % 2 === 1));
    expect([subtask, onTimeSubtask].map((id) => byId.get(id)!.onTime)).toEqual([false, true]);
    expect(byId.get(onTimeSubtask)!.priority).toBeNull();
    expect(byId.get(backfilled)).toMatchObject({ priority: 'URGENT', onTime: false });
    expect(byId.get(milestone)!.priority).toBeNull();
  });

  it('계정이 없으면 아무것도 지급하지 않는다', async () => {
    await doneTicket('완료');
    const client = await t.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM users');
      await client.query(sqlOf(12));
      const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM exp_events');
      expect(rows[0].n).toBe(0);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
    expect(await t.db.select().from(users).where(eq(users.id, tester))).toHaveLength(1);
  });
});
