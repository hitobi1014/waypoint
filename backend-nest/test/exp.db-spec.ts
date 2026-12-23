import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { expEvents, milestones as milestoneTable, tickets, users, type ExpSourceType } from '../src/db/schema/index.js';
import { LabelModule } from '../src/label/label.module.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';
import { MilestoneService } from '../src/milestone/milestone.service.js';
import { PlayerModule } from '../src/player/player.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { TicketModule } from '../src/ticket/ticket.module.js';
import { TicketService } from '../src/ticket/ticket.service.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

/** 서울 2026-12-10 12:00 */
const START = new Date('2026-12-10T03:00:00Z');
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);

describe('EXP 지급·회수', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  let projectId: number;
  let me: number;
  let other: number;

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
    app.clock.set(START);
    browser = await loginAsTester(app);
    const [tester] = await t.db.select().from(users);
    me = tester.id;
    [{ id: other }] = await t.db
      .insert(users)
      .values({ provider: 'GITHUB', githubId: 999, username: 'other' })
      .returning({ id: users.id });
  });
  beforeEach(async () => {
    app.clock.set(START);
    projectId = (await seed.project()).id;
  });
  afterEach(async () => {
    await clearProjects(t);
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const ticketService = () => app.app.get(TicketService, { strict: false });
  const milestoneService = () => app.app.get(MilestoneService, { strict: false });

  const create = async (
    title: string,
    values: { status?: string; priority?: string; dueDate?: string; parent?: number; milestoneId?: number } = {},
  ): Promise<number> => {
    const res = await browser.post('/api/tickets', {
      body: {
        projectId,
        title,
        status: values.status ?? 'TODO',
        priority: values.priority ?? 'MEDIUM',
        dueDate: values.dueDate ?? null,
        parentTicketId: values.parent ?? null,
        milestoneId: values.milestoneId ?? null,
      },
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return res.body.data.id;
  };
  const changeStatus = async (id: number, status: string) =>
    expect((await browser.patch(`/api/tickets/${id}/status`, { body: { status } })).status).toBe(204);
  const update = async (id: number, title: string, values: { status: string; priority?: string; dueDate?: string }) => {
    const res = await browser.patch(`/api/tickets/${id}`, {
      body: { title, status: values.status, priority: values.priority ?? 'MEDIUM', dueDate: values.dueDate ?? null },
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
  };
  const milestone = async (title: string) => (await seed.milestone(projectId, { title })).id;
  const updateMilestone = async (id: number, title: string, status: string) => {
    const res = await browser.patch(`/api/milestones/${id}`, { body: { title, status } });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
  };

  const event = async (sourceId: number, sourceType: ExpSourceType = 'TICKET') => {
    const [row] = await t.db
      .select()
      .from(expEvents)
      .where(and(eq(expEvents.sourceType, sourceType), eq(expEvents.sourceId, sourceId)));
    return row;
  };
  const eventCount = async () => (await t.db.select().from(expEvents)).length;

  describe('티켓', () => {
    it('DONE 으로 생성, 상태 변경, 티켓 수정, 서브태스크의 모든 경로에서 요청한 계정에 지급한다', async () => {
      const createdDone = await create('생성', { status: 'DONE', priority: 'URGENT' });
      const byStatus = await create('상태 변경', { priority: 'LOW' });
      await changeStatus(byStatus, 'DONE');
      const byUpdate = await create('수정');
      await update(byUpdate, '수정', { status: 'DONE' });
      const subCreatedDone = await create('서브 생성', { status: 'DONE', parent: byStatus });
      const subByStatus = await create('서브 체크', { parent: byStatus });
      await changeStatus(subByStatus, 'DONE');

      expect((await event(createdDone)).amount).toBe(50);
      expect((await event(byStatus)).amount).toBe(10);
      expect((await event(byUpdate)).amount).toBe(20);
      expect((await event(subCreatedDone, 'SUBTASK')).amount).toBe(5);
      expect((await event(subByStatus, 'SUBTASK')).amount).toBe(5);
      expect(new Set((await t.db.select().from(expEvents)).map((e) => e.userId))).toEqual(new Set([me]));
    });

    it('DONE 이 아닌 생성과 상태 변경은 이력을 만들지 않는다', async () => {
      const id = await create('할 일', { status: 'TODO' });
      await changeStatus(id, 'IN_PROGRESS');
      expect(await eventCount()).toBe(0);
    });

    it('수정 요청에서 완료와 함께 바꾼 제목, 우선순위, 마감일로 지급한다', async () => {
      const id = await create('옛 제목', { priority: 'LOW' });

      await update(id, '새 제목', { status: 'DONE', priority: 'URGENT', dueDate: '2026-12-10' });

      expect(await event(id)).toMatchObject({ title: '새 제목', amount: 60, priority: 'URGENT', onTime: true });
    });

    it('마감일 다음 날 서울 0시에 완료하면 보너스가 없다', async () => {
      app.clock.set(new Date('2026-12-10T15:00:00Z')); // 서울 12/11 00:00
      const id = await create('늦음', { status: 'DONE', dueDate: '2026-12-10' });
      expect(await event(id)).toMatchObject({ amount: 20, onTime: false });
    });

    it('서브태스크 이력은 우선순위가 없고 기한 내면 6 이다', async () => {
      const parent = await create('부모');
      const sub = await create('자식', { status: 'DONE', parent, dueDate: '2026-12-10', priority: 'URGENT' });
      expect(await event(sub, 'SUBTASK')).toMatchObject({ amount: 6, priority: null, onTime: true });
    });

    it('이미 DONE 인 티켓을 다시 DONE 으로 저장해도 변화가 없다', async () => {
      const id = await create('완료', { status: 'DONE' });
      const before = await event(id);
      app.clock.set(at(3600));

      await changeStatus(id, 'DONE');
      await update(id, '바뀐 제목', { status: 'DONE', priority: 'URGENT' });

      const after = await event(id);
      expect(after).toMatchObject({ id: before.id, amount: 20, title: '완료', revokedAt: null });
      expect(after.awardedAt).toEqual(START);
    });

    it('DONE 에서 벗어나면 회수하고, 다시 완료하면 금액, 시각, 계정을 유지한 채 되살린다', async () => {
      const id = await create('완료', { status: 'DONE', priority: 'LOW' });
      const original = await event(id);

      app.clock.set(at(60));
      await changeStatus(id, 'TODO');
      expect((await event(id)).revokedAt).toEqual(at(60));
      // 회수한 뒤 DONE 이 아닌 상태 사이를 옮겨도 최초 회수 시각을 유지한다
      app.clock.set(at(120));
      await changeStatus(id, 'IN_PROGRESS');
      expect((await event(id)).revokedAt).toEqual(at(60));

      // 다른 계정이 다시 완료해도 이력의 주인은 처음 받은 계정이다
      app.clock.set(at(86_400));
      await ticketService().updateTicketStatus(id, { status: 'DONE' }, other);

      const restored = await event(id);
      expect(await eventCount()).toBe(1);
      expect(restored).toMatchObject({ id: original.id, amount: 10, userId: me, revokedAt: null });
      expect(restored.awardedAt).toEqual(START);
    });

    it('수정 요청으로 DONE 에서 벗어나도 회수한다', async () => {
      const id = await create('완료', { status: 'DONE' });
      app.clock.set(at(60));
      await update(id, '완료', { status: 'REVIEW' });
      expect((await event(id)).revokedAt).toEqual(at(60));
    });

    it('티켓을 삭제해도 서브태스크까지 이력이 남는다', async () => {
      const parent = await create('부모', { status: 'DONE' });
      const sub = await create('자식', { status: 'DONE', parent });

      expect((await browser.delete(`/api/tickets/${parent}`)).status).toBe(204);

      expect(await event(parent)).toBeDefined();
      expect(await event(sub, 'SUBTASK')).toBeDefined();
    });

    it('실패한 요청은 이력을 남기지 않는다 (상태 변경과 같은 트랜잭션)', async () => {
      const id = await create('티켓');
      const res = await browser.patch(`/api/tickets/${id}`, {
        body: { title: '', status: 'DONE', priority: 'MEDIUM' },
      });
      expect(res.status).toBe(400);
      expect(await eventCount()).toBe(0);
    });
  });

  describe('마일스톤', () => {
    it('완료 티켓이 있는 마일스톤을 DONE 으로 바꾸면 새 제목으로 50 을 지급한다', async () => {
      const id = await milestone('옛 이름');
      await create('완료', { status: 'DONE', milestoneId: id });

      await updateMilestone(id, 'MVP', 'DONE');

      expect(await event(id, 'MILESTONE')).toMatchObject({ amount: 50, title: 'MVP', userId: me });
    });

    it('완료 티켓이 없으면 지급하지 않는다 (미완료 티켓과 완료한 서브태스크만 있는 경우 포함)', async () => {
      const id = await milestone('빈');
      const open = await create('미완료', { milestoneId: id });
      await create('서브만 완료', { status: 'DONE', parent: open, milestoneId: id });

      await updateMilestone(id, '빈', 'DONE');

      expect(await event(id, 'MILESTONE')).toBeUndefined();
    });

    it('DONE 에서 벗어나면 회수하고, 완료 티켓이 있어야 되살린다', async () => {
      const id = await milestone('MVP');
      const ticket = await create('완료', { status: 'DONE', milestoneId: id });
      await updateMilestone(id, 'MVP', 'DONE');
      await updateMilestone(id, 'MVP', 'IN_PROGRESS');
      expect((await event(id, 'MILESTONE')).revokedAt).not.toBeNull();

      await changeStatus(ticket, 'TODO');
      await updateMilestone(id, 'MVP', 'DONE');
      expect((await event(id, 'MILESTONE')).revokedAt).not.toBeNull();

      await updateMilestone(id, 'MVP', 'PLANNED');
      await changeStatus(ticket, 'DONE');
      app.clock.set(at(86_400));
      await updateMilestone(id, 'MVP', 'DONE');

      const restored = await event(id, 'MILESTONE');
      expect(restored.revokedAt).toBeNull();
      expect(restored.awardedAt).toEqual(START);
    });

    it('상태가 바뀌지 않는 수정은 이력을 건드리지 않는다', async () => {
      const id = await milestone('MVP');
      await create('완료', { status: 'DONE', milestoneId: id });
      await updateMilestone(id, 'MVP', 'DONE');
      app.clock.set(at(60));

      await updateMilestone(id, '이름만 변경', 'DONE');

      expect(await event(id, 'MILESTONE')).toMatchObject({ title: 'MVP', revokedAt: null });
    });

    it('마일스톤과 프로젝트를 삭제해도 이력이 남는다', async () => {
      const id = await milestone('MVP');
      await create('완료', { status: 'DONE', milestoneId: id });
      await updateMilestone(id, 'MVP', 'DONE');

      expect((await browser.delete(`/api/milestones/${id}`)).status).toBe(204);
      expect((await browser.delete(`/api/projects/${projectId}`)).status).toBe(204);

      expect((await event(id, 'MILESTONE')).revokedAt).toBeNull();
      expect(await eventCount()).toBe(2);
    });
  });

  describe('동시 요청', () => {
    /** 모두 같은 순간에 시작한다 (연결 풀이 작아 실제로는 풀 크기만큼씩 동시에 간다) */
    const concurrently = async <T>(tasks: Array<() => Promise<T>>) => Promise.allSettled(tasks.map((task) => task()));
    const failures = (results: PromiseSettledResult<unknown>[]) =>
      results.filter((r): r is PromiseRejectedResult => r.status === 'rejected').map((r) => String(r.reason));

    it('같은 티켓을 동시에 완료해도 예외 없이 이력은 1건이다', async () => {
      for (let round = 0; round < 5; round++) {
        const id = await create(`동시 ${round}`);
        const results = await concurrently(
          Array.from({ length: 8 }, () => () => ticketService().updateTicketStatus(id, { status: 'DONE' }, me)),
        );
        expect(failures(results)).toEqual([]);
        expect((await event(id)).revokedAt).toBeNull();
      }
      expect(await eventCount()).toBe(5);
    });

    it('티켓 100건을 각각 동시에 두 번씩 완료하면 이력은 1건씩이다', async () => {
      const ids: number[] = [];
      for (let i = 0; i < 100; i++) ids.push((await seed.ticket(projectId, { title: `t${i}` })).id);

      // 연결이 한꺼번에 몰려 끊기지 않도록 20개 티켓(40건)씩 보낸다. 같은 티켓의 두 요청은 항상 같은 묶음이다
      const results: Array<{ status: number }> = [];
      for (let start = 0; start < ids.length; start += 20) {
        results.push(
          ...(await Promise.all(
            ids
              .slice(start, start + 20)
              .flatMap((id) => [
                browser.patch(`/api/tickets/${id}/status`, { body: { status: 'DONE' } }),
                browser.patch(`/api/tickets/${id}`, { body: { title: 't', status: 'DONE', priority: 'MEDIUM' } }),
              ]),
          )),
        );
      }

      expect(results.map((r) => r.status).filter((s) => s >= 400)).toEqual([]);
      const rows = await t.db.select().from(expEvents);
      expect(rows).toHaveLength(100);
      expect(new Set(rows.map((r) => r.sourceId))).toEqual(new Set(ids));
      expect(rows.every((r) => r.revokedAt === null && r.amount === 20)).toBe(true);
    });

    it('같은 마일스톤을 동시에 완료해도 예외 없이 이력은 1건이다', async () => {
      for (let round = 0; round < 5; round++) {
        const id = await milestone(`동시 ${round}`);
        await create(`완료 ${round}`, { status: 'DONE', milestoneId: id });
        const request = { title: `동시 ${round}`, status: 'DONE' } as Parameters<
          MilestoneService['updateMilestone']
        >[1];

        const results = await concurrently(
          Array.from({ length: 8 }, () => () => milestoneService().updateMilestone(id, request, me)),
        );

        expect(failures(results)).toEqual([]);
        expect(await event(id, 'MILESTONE')).toBeDefined();
      }
    });

    /**
     * 잠금이 있는지 결정적으로 확인한다. 다른 트랜잭션이 상태를 DONE 으로 바꾸고 아직 커밋하지 않은 동안 요청을 보낸다.
     * 잠그고 읽으면 커밋을 기다렸다가 이미 DONE 인 것을 보고 아무것도 하지 않지만,
     * 잠그지 않으면 옛 상태(TODO)를 읽어 DONE 으로 바꾸는 줄 알고 이력을 지급한다.
     */
    const whileOtherTransactionHolds = async (hold: string, params: number[], request: () => Promise<unknown>) => {
      const client = await t.pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(hold, params);
        const pending = request();
        await new Promise((resolve) => setTimeout(resolve, 300));
        await client.query('COMMIT');
        await pending;
      } finally {
        client.release();
      }
    };

    it('티켓 상태 변경은 행 잠금을 기다렸다가 커밋된 최신 상태를 읽는다', async () => {
      const id = (await seed.ticket(projectId, { status: 'TODO' })).id;

      await whileOtherTransactionHolds("UPDATE tickets SET status = 'DONE' WHERE id = $1", [id], () =>
        ticketService().updateTicketStatus(id, { status: 'DONE' }, me),
      );

      expect(await eventCount()).toBe(0);
    });

    it('티켓 수정도 행 잠금을 기다렸다가 커밋된 최신 상태를 읽는다', async () => {
      const id = (await seed.ticket(projectId, { status: 'TODO' })).id;

      await whileOtherTransactionHolds("UPDATE tickets SET status = 'DONE' WHERE id = $1", [id], () =>
        browser.patch(`/api/tickets/${id}`, { body: { title: '티켓', status: 'DONE', priority: 'MEDIUM' } }),
      );

      expect(await eventCount()).toBe(0);
    });

    it('마일스톤 수정은 행 잠금을 기다렸다가 커밋된 최신 상태를 읽는다', async () => {
      const id = await milestone('MVP');
      await seed.ticket(projectId, { status: 'DONE', milestoneId: id });

      await whileOtherTransactionHolds("UPDATE milestones SET status = 'DONE' WHERE id = $1", [id], () =>
        browser.patch(`/api/milestones/${id}`, { body: { title: 'MVP', status: 'DONE' } }),
      );

      expect(await event(id, 'MILESTONE')).toBeUndefined();
    });

    it('상태가 뒤섞인 540건을 동시에 보내도 티켓 상태와 이력이 어긋나지 않는다', async () => {
      // 재현 가능하도록 시드를 고정한 난수
      let seedValue = 20_261_210;
      const random = (n: number) => {
        seedValue = (seedValue * 1_664_525 + 1_013_904_223) % 4_294_967_296;
        return Math.floor((seedValue / 4_294_967_296) * n);
      };

      const milestones = await Promise.all([1, 2, 3].map((i) => milestone(`m${i}`)));
      const parents: number[] = [];
      for (let i = 0; i < 24; i++) {
        parents.push((await seed.ticket(projectId, { title: `t${i}`, milestoneId: milestones[i % 3] })).id);
      }
      const subtasks: number[] = [];
      for (let i = 0; i < 6; i++) {
        subtasks.push((await seed.ticket(projectId, { title: `s${i}`, parentTicketId: parents[i] })).id);
      }
      const all = [...parents, ...subtasks];
      const statuses = ['DONE', 'TODO', 'IN_PROGRESS', 'DONE', 'REVIEW'];

      const operations: Array<() => Promise<{ status: number }>> = [];
      for (let i = 0; i < 540; i++) {
        const kind = random(10);
        const status = statuses[random(statuses.length)];
        if (kind < 5) {
          const id = all[random(all.length)];
          operations.push(() => browser.patch(`/api/tickets/${id}/status`, { body: { status } }));
        } else if (kind < 9) {
          const id = all[random(all.length)];
          operations.push(() =>
            browser.patch(`/api/tickets/${id}`, { body: { title: `수정 ${i}`, status, priority: 'HIGH' } }),
          );
        } else {
          const id = milestones[random(3)];
          const next = ['DONE', 'IN_PROGRESS', 'DONE', 'PLANNED'][random(4)];
          operations.push(() => browser.patch(`/api/milestones/${id}`, { body: { title: `m${id}`, status: next } }));
        }
      }
      // 한 번에 45건씩 동시에 보낸다 (12묶음)
      const statusesSeen: number[] = [];
      for (let start = 0; start < operations.length; start += 45) {
        const results = await Promise.all(operations.slice(start, start + 45).map((run) => run()));
        statusesSeen.push(...results.map((r) => r.status));
      }
      expect(statusesSeen.filter((s) => s >= 400)).toEqual([]);

      // 불변식: 완료 상태 ⇔ 유효한 이력. 완료가 아니면 이력이 없거나 회수되어 있다
      const mismatches: string[] = [];
      for (const id of all) {
        const [ticket] = await t.db.select().from(tickets).where(eq(tickets.id, id));
        const row = await event(id, ticket.parentTicketId === null ? 'TICKET' : 'SUBTASK');
        const done = ticket.status === 'DONE';
        if (done && (!row || row.revokedAt !== null)) mismatches.push(`ticket ${id}: DONE 인데 유효한 이력이 없음`);
        if (!done && row && row.revokedAt === null)
          mismatches.push(`ticket ${id}: ${ticket.status} 인데 이력이 유효함`);
      }
      for (const id of milestones) {
        const [row] = await t.db.select().from(milestoneTable).where(eq(milestoneTable.id, id));
        const ledger = await event(id, 'MILESTONE');
        if (row.status !== 'DONE' && ledger && ledger.revokedAt === null) {
          mismatches.push(`milestone ${id}: ${row.status} 인데 이력이 유효함`);
        }
      }
      expect(mismatches).toEqual([]);
      // 이력은 대상 하나당 1건이다 (유니크 제약이 보장하므로 개수가 대상 수를 넘지 않는다)
      expect(await eventCount()).toBeLessThanOrEqual(all.length + milestones.length);
    });
  });
});
