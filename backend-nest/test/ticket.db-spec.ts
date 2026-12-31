import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ticketLabels, tickets } from '../src/db/schema/index.js';
import { LabelModule } from '../src/label/label.module.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { TicketModule } from '../src/ticket/ticket.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seedLabel, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('티켓 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [ProjectModule, MilestoneModule, LabelModule, TicketModule]);
    browser = await loginAsTester(app);
  });
  afterEach(async () => {
    await clearProjects(t);
    await t.pool.query('TRUNCATE labels RESTART IDENTITY CASCADE');
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const form = {
    title: '제목',
    description: null,
    status: 'TODO',
    priority: 'MEDIUM',
    milestoneId: null,
    dueDate: null,
    estimatedHours: null,
    externalRef: null,
    labelIds: null,
  };
  const create = (body: object) => browser.post('/api/tickets', { body });
  const update = (id: number, body: object) => browser.patch(`/api/tickets/${id}`, { body });
  const setStatus = (id: number, status: string) => browser.patch(`/api/tickets/${id}/status`, { body: { status } });
  const setDueDate = (id: number, dueDate: string | null) =>
    browser.patch(`/api/tickets/${id}/due-date`, { body: { dueDate } });
  const get = (id: number) => browser.get(`/api/tickets/${id}`);
  const row = async (id: number) => (await t.db.select().from(tickets).where(eq(tickets.id, id)))[0];
  const fieldErrors = (res: { body: { error: { fieldErrors: Array<{ field: string; message: string }> } } }) =>
    res.body.error.fieldErrors.map((e) => [e.field, e.message]);

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/tickets')).status).toBe(401);
  });

  describe('생성 POST /api/tickets', () => {
    it('모든 필드를 저장하고 201 로 응답한다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, { title: 'M' });
      const res = await create({
        projectId: p.id,
        milestoneId: m.id,
        title: '티켓',
        description: '설명',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: '2026-01-10',
        estimatedHours: 2.5,
        externalRef: '#12',
        labelIds: [],
      });

      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({
        id: expect.any(Number),
        key: `${p.key}-1`,
        projectId: p.id,
        milestoneId: m.id,
        title: '티켓',
        description: '설명',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: '2026-01-10',
        estimatedHours: 2.5,
        externalRef: '#12',
        position: 0,
        labels: [],
        parentTicketId: null,
        parentTicketTitle: null,
        subtasks: [],
        subtaskCount: 0,
        doneSubtaskCount: 0,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('번호는 프로젝트마다 1번부터 이어지고, 지운 번호는 다시 쓰지 않는다', async () => {
      const a = await seed.project();
      const b = await seed.project();
      const make = async (projectId: number, extra: object = {}) =>
        (await create({ ...form, projectId, ...extra })).body.data;

      const first = await make(a.id);
      expect(first.key).toBe(`${a.key}-1`);
      expect((await make(b.id)).key).toBe(`${b.key}-1`);
      const sub = await make(a.id, { parentTicketId: first.id });
      expect(sub.key).toBe(`${a.key}-2`);
      await browser.delete(`/api/tickets/${sub.id}`);
      expect((await make(a.id)).key).toBe(`${a.key}-3`);
    });

    it('동시에 만들어도 번호가 겹치거나 비지 않고, 프로젝트의 수정 시각은 그대로다', async () => {
      const p = await seed.project();
      const results = await Promise.all(Array.from({ length: 8 }, () => create({ ...form, projectId: p.id })));
      expect(results.map((res) => res.status)).toEqual(Array(8).fill(201));
      const numbers = results.map((res) => Number(res.body.data.key.split('-')[1]));
      expect(numbers.sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      const [saved] = (await browser.get('/api/projects')).body.data;
      expect(saved.updatedAt).toBe(p.updatedAt.toISOString());
    });

    it('위치는 같은 프로젝트, 상태(칸반 컬럼)의 맨 끝: 비어 있으면 0, 있으면 최대값 + 1', async () => {
      const p = await seed.project();
      const other = await seed.project();
      expect((await create({ ...form, projectId: p.id })).body.data.position).toBe(0);
      expect((await create({ ...form, projectId: p.id })).body.data.position).toBe(1);
      expect((await create({ ...form, projectId: p.id, status: 'DONE' })).body.data.position).toBe(0);
      expect((await create({ ...form, projectId: other.id })).body.data.position).toBe(0);
      await seed.ticket(p.id, { status: 'REVIEW', position: 7 });
      expect((await create({ ...form, projectId: p.id, status: 'REVIEW' })).body.data.position).toBe(8);
    });

    it('없는 프로젝트와 삭제된 프로젝트는 404 PROJECT_NOT_FOUND', async () => {
      const gone = await seed.project({ deletedAt: new Date() });
      for (const projectId of [gone.id, 99999]) {
        const res = await create({ ...form, projectId });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
      }
    });

    describe('마일스톤', () => {
      it('없는 마일스톤은 마감일이 없어도 404 MILESTONE_NOT_FOUND', async () => {
        const p = await seed.project();
        const res = await create({ ...form, projectId: p.id, milestoneId: 99999 });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('MILESTONE_NOT_FOUND');
      });

      it('삭제된 마일스톤은 404', async () => {
        const p = await seed.project();
        const m = await seed.milestone(p.id, { deletedAt: new Date() });
        expect((await create({ ...form, projectId: p.id, milestoneId: m.id })).status).toBe(404);
      });

      it('다른 프로젝트의 마일스톤은 400', async () => {
        const p = await seed.project();
        const other = await seed.project();
        const m = await seed.milestone(other.id);
        const res = await create({ ...form, projectId: p.id, milestoneId: m.id });
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe(`마일스톤 프로젝트ID(${other.id})와 티켓 프로젝트ID(${p.id})가 다릅니다.`);
      });

      it('마감일이 마일스톤 기간 밖이면 400, 안이거나 마감일이 없으면 통과', async () => {
        const p = await seed.project();
        const m = await seed.milestone(p.id, { startDate: '2026-02-01', dueDate: '2026-02-28' });
        const bad = await create({ ...form, projectId: p.id, milestoneId: m.id, dueDate: '2026-03-01' });
        expect(bad.status).toBe(400);
        expect(bad.body.error.message).toBe('티켓 기간은 마일스톤 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다');
        expect((await create({ ...form, projectId: p.id, milestoneId: m.id, dueDate: '2026-02-28' })).status).toBe(201);
        expect((await create({ ...form, projectId: p.id, milestoneId: m.id })).status).toBe(201);
      });
    });

    describe('라벨', () => {
      it('연결을 저장하고 이름순으로 응답한다', async () => {
        const p = await seed.project();
        const b = await seedLabel(t, { name: 'b' });
        const a = await seedLabel(t, { name: 'a' });
        const res = await create({ ...form, projectId: p.id, labelIds: [b.id, a.id] });
        expect(res.body.data.labels.map((l: { name: string }) => l.name)).toEqual(['a', 'b']);
        expect(await t.db.select().from(ticketLabels)).toHaveLength(2);
      });

      it('같은 라벨 ID 가 중복으로 와도 한 번만 연결한다 (500 이 아니다)', async () => {
        const p = await seed.project();
        const a = await seedLabel(t);
        const res = await create({ ...form, projectId: p.id, labelIds: [a.id, a.id, a.id] });
        expect(res.status).toBe(201);
        expect(res.body.data.labels).toHaveLength(1);
      });

      it('없는 라벨이 있으면 404 LABEL_NOT_FOUND 이고 티켓은 저장하지 않는다', async () => {
        const p = await seed.project();
        const a = await seedLabel(t);
        const res = await create({ ...form, projectId: p.id, labelIds: [a.id, 99999] });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('LABEL_NOT_FOUND');
        expect(await t.db.select().from(tickets)).toEqual([]);
      });
    });

    describe('서브태스크', () => {
      it('부모를 지정하면 서브태스크로 만들고 위치는 부모의 서브태스크 맨 끝', async () => {
        const p = await seed.project();
        const parent = await seed.ticket(p.id, { title: '부모' });
        const first = await create({ ...form, projectId: p.id, parentTicketId: parent.id });
        const second = await create({ ...form, projectId: p.id, parentTicketId: parent.id, status: 'DONE' });
        expect(first.status).toBe(201);
        expect(first.body.data).toMatchObject({ parentTicketId: parent.id, parentTicketTitle: '부모', position: 0 });
        expect(second.body.data.position).toBe(1);
      });

      it('마일스톤은 부모 것을 따라가지 않고 요청 값 그대로 (없으면 null)', async () => {
        const p = await seed.project();
        const m = await seed.milestone(p.id);
        const parent = await seed.ticket(p.id, { milestoneId: m.id });
        const res = await create({ ...form, projectId: p.id, parentTicketId: parent.id });
        expect(res.body.data.milestoneId).toBeNull();
        const other = await seed.milestone(p.id);
        const withMilestone = await create({
          ...form,
          projectId: p.id,
          parentTicketId: parent.id,
          milestoneId: other.id,
        });
        expect(withMilestone.body.data.milestoneId).toBe(other.id);
      });

      it('없는 부모는 404 TICKET_NOT_FOUND', async () => {
        const p = await seed.project();
        const res = await create({ ...form, projectId: p.id, parentTicketId: 99999 });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('TICKET_NOT_FOUND');
      });

      it('서브태스크의 하위 티켓(2 depth)은 400 SUBTASK_DEPTH_EXCEEDED', async () => {
        const p = await seed.project();
        const parent = await seed.ticket(p.id);
        const sub = await seed.ticket(p.id, { parentTicketId: parent.id });
        const res = await create({ ...form, projectId: p.id, parentTicketId: sub.id });
        expect(res.status).toBe(400);
        expect(res.body.error).toEqual({
          code: 'SUBTASK_DEPTH_EXCEEDED',
          message: `티켓 ID: ${sub.id} 는 서브태스크이므로 하위 티켓을 만들 수 없습니다`,
        });
      });

      it('다른 프로젝트의 티켓은 부모가 될 수 없다 (400)', async () => {
        const p = await seed.project();
        const other = await seed.project();
        const parent = await seed.ticket(other.id);
        const res = await create({ ...form, projectId: p.id, parentTicketId: parent.id });
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe(
          `부모 티켓 프로젝트ID(${other.id})와 서브태스크 프로젝트ID(${p.id})가 다릅니다.`,
        );
      });

      it('마감일이 부모보다 늦으면 400 SUBTASK_DUE_DATE_AFTER_PARENT, 같은 날은 허용', async () => {
        const p = await seed.project();
        const parent = await seed.ticket(p.id, { dueDate: '2026-01-10' });
        const bad = await create({ ...form, projectId: p.id, parentTicketId: parent.id, dueDate: '2026-01-11' });
        expect(bad.status).toBe(400);
        expect(bad.body.error.code).toBe('SUBTASK_DUE_DATE_AFTER_PARENT');
        expect(bad.body.error.message).toBe(
          '서브태스크의 마감일은 부모 티켓의 마감일(2026-01-10)보다 늦을 수 없습니다',
        );
        expect(
          (await create({ ...form, projectId: p.id, parentTicketId: parent.id, dueDate: '2026-01-10' })).status,
        ).toBe(201);
      });
    });

    it('검증 실패는 400 fieldErrors', async () => {
      const p = await seed.project();
      const bad = await create({
        projectId: 0,
        milestoneId: 0,
        parentTicketId: 0,
        title: ' ',
        description: 'x'.repeat(5001),
        status: 'TODO',
        priority: 'LOW',
        estimatedHours: -1,
        externalRef: 'x'.repeat(256),
      });
      expect(bad.status).toBe(400);
      expect(fieldErrors(bad)).toEqual([
        ['projectId', '프로젝트ID는 1 이상이어야 합니다.'],
        ['milestoneId', '마일스톤ID는 1 이상이어야 합니다.'],
        ['title', '티켓 제목은 필수입니다'],
        ['description', '설명은 5000자를 초과할 수 없습니다.'],
        ['estimatedHours', '예상 시간은 0 이상이어야 합니다.'],
        ['externalRef', '최대 길이는 255자입니다'],
        ['parentTicketId', '부모 티켓ID는 1 이상이어야 합니다.'],
      ]);
      expect(fieldErrors(await create({ ...form, projectId: p.id, title: 'a'.repeat(101) }))).toEqual([
        ['title', '티켓 제목은 100자를 초과할 수 없습니다.'],
      ]);
      expect((await create({ projectId: p.id, title: 'a' })).status).toBe(400); // status, priority 필수
      expect((await create({ ...form, projectId: p.id, status: 'NOPE' })).status).toBe(400);
      expect((await create({ ...form, projectId: p.id, dueDate: '2026-02-30' })).status).toBe(400);
    });

    it('예상 시간은 정수부 8자리, 소수 2자리까지', async () => {
      const p = await seed.project();
      for (const estimatedHours of [0, 0.25, 12345678.99]) {
        expect((await create({ ...form, projectId: p.id, estimatedHours })).status, String(estimatedHours)).toBe(201);
      }
      for (const estimatedHours of [123456789, 1.234]) {
        expect((await create({ ...form, projectId: p.id, estimatedHours })).status, String(estimatedHours)).toBe(400);
      }
    });
  });

  describe('목록 GET /api/tickets', () => {
    it('티켓이 없으면 빈 배열', async () => {
      const p = await seed.project();
      expect((await browser.get(`/api/tickets?projectId=${p.id}`)).body.data).toEqual([]);
      expect((await browser.get('/api/tickets')).body.data).toEqual([]);
    });

    it('모든 필드를 내려준다 (프로젝트 이름, 마일스톤 제목, 이름순 라벨, 서브태스크 수)', async () => {
      const p = await seed.project({ name: '프로젝트' });
      const m = await seed.milestone(p.id, { title: '마일스톤' });
      const ticket = await seed.ticket(p.id, {
        milestoneId: m.id,
        title: '티켓',
        status: 'REVIEW',
        priority: 'URGENT',
        dueDate: '2026-01-10',
        estimatedHours: 1.5,
        position: 4,
      });
      await seed.ticket(p.id, { parentTicketId: ticket.id, status: 'DONE' });
      await seed.ticket(p.id, { parentTicketId: ticket.id, status: 'TODO' });
      const b = await seedLabel(t, { name: 'b' });
      const a = await seedLabel(t, { name: 'a' });
      await t.db.insert(ticketLabels).values([
        { ticketId: ticket.id, labelId: b.id },
        { ticketId: ticket.id, labelId: a.id },
      ]);

      const [item] = (await browser.get(`/api/tickets?projectId=${p.id}`)).body.data;
      expect(item).toEqual({
        id: ticket.id,
        key: `${p.key}-1`,
        projectId: p.id,
        projectName: '프로젝트',
        milestoneId: m.id,
        title: '티켓',
        status: 'REVIEW',
        priority: 'URGENT',
        dueDate: '2026-01-10',
        position: 4,
        estimatedHours: 1.5,
        updatedAt: ticket.updatedAt.toISOString(),
        labels: [
          { id: a.id, name: 'a', color: '#112233', description: null },
          { id: b.id, name: 'b', color: '#112233', description: null },
        ],
        milestoneTitle: '마일스톤',
        subtaskCount: 2,
        doneSubtaskCount: 1,
        parentTicketId: null,
        parentTicketTitle: null,
        parentTicketDueDate: null,
      });
    });

    it('삭제된 마일스톤이면 milestoneTitle 은 null', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, { deletedAt: new Date() });
      await seed.ticket(p.id, { milestoneId: m.id });
      const [item] = (await browser.get(`/api/tickets?projectId=${p.id}`)).body.data;
      expect(item.milestoneId).toBe(m.id);
      expect(item.milestoneTitle).toBeNull();
    });

    it('프로젝트를 지정하면 상태(문자열 순) > 위치 > id 순', async () => {
      const p = await seed.project();
      const a = await seed.ticket(p.id, { title: 'TODO-1', status: 'TODO', position: 1 });
      const b = await seed.ticket(p.id, { title: 'TODO-0', status: 'TODO', position: 0 });
      const c = await seed.ticket(p.id, { title: 'BACKLOG', status: 'BACKLOG', position: 5 });
      const d = await seed.ticket(p.id, { title: 'DONE', status: 'DONE', position: 0 });
      const e = await seed.ticket(p.id, { title: 'TODO-0b', status: 'TODO', position: 0 });
      const ids = (await browser.get(`/api/tickets?projectId=${p.id}`)).body.data.map((x: { id: number }) => x.id);
      expect(ids).toEqual([c.id, d.id, b.id, e.id, a.id]); // BACKLOG < DONE < TODO
    });

    it('전체 조회는 프로젝트 > 상태 > 위치 순이고 삭제된 프로젝트의 티켓은 없다', async () => {
      const p1 = await seed.project();
      const p2 = await seed.project();
      const gone = await seed.project({ deletedAt: new Date() });
      const t2 = await seed.ticket(p2.id, { title: 'p2' });
      const t1 = await seed.ticket(p1.id, { title: 'p1' });
      await seed.ticket(gone.id, { title: '삭제된 프로젝트' });
      const ids = (await browser.get('/api/tickets')).body.data.map((x: { id: number }) => x.id);
      expect(ids).toEqual([t1.id, t2.id]);
    });

    it('서브태스크는 includeSubtasks=true 일 때만 포함되고 부모 정보가 채워진다', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, { title: '부모', dueDate: '2026-01-20' });
      const sub = await seed.ticket(p.id, { title: '서브', parentTicketId: parent.id });

      const without = (await browser.get(`/api/tickets?projectId=${p.id}`)).body.data;
      expect(without.map((x: { id: number }) => x.id)).toEqual([parent.id]);
      expect((await browser.get(`/api/tickets?projectId=${p.id}&includeSubtasks=false`)).body.data).toHaveLength(1);

      const withSubtasks = (await browser.get(`/api/tickets?projectId=${p.id}&includeSubtasks=true`)).body.data;
      const item = withSubtasks.find((x: { id: number }) => x.id === sub.id);
      expect(item).toMatchObject({
        parentTicketId: parent.id,
        parentTicketTitle: '부모',
        parentTicketDueDate: '2026-01-20',
      });
    });

    it('기간 조회: 경계 포함, 마감일 없는 티켓 제외, 마감일 > 위치 > id 순', async () => {
      const p = await seed.project();
      const late = await seed.ticket(p.id, { title: 'late', dueDate: '2026-01-31', position: 0 });
      const early1 = await seed.ticket(p.id, { title: 'early1', dueDate: '2026-01-01', position: 1 });
      const early0 = await seed.ticket(p.id, { title: 'early0', dueDate: '2026-01-01', position: 0 });
      await seed.ticket(p.id, { title: '없음' });
      await seed.ticket(p.id, { title: '범위 밖', dueDate: '2026-02-01' });
      const res = await browser.get(`/api/tickets?projectId=${p.id}&dueDateFrom=2026-01-01&dueDateTo=2026-01-31`);
      expect(res.body.data.map((x: { id: number }) => x.id)).toEqual([early0.id, early1.id, late.id]);
      const sameDay = await browser.get(`/api/tickets?dueDateFrom=2026-01-01&dueDateTo=2026-01-01`);
      expect(sameDay.body.data).toHaveLength(2);
    });

    it('기간은 쌍으로만 허용 (한쪽만 400), 시작이 종료보다 늦으면 400', async () => {
      const only = await browser.get('/api/tickets?dueDateFrom=2026-01-01');
      expect(only.status).toBe(400);
      expect(only.body.error.message).toBe('dueDateFrom과 dueDateTo는 함께 지정해야 합니다');
      const reversed = await browser.get('/api/tickets?dueDateFrom=2026-02-01&dueDateTo=2026-01-01');
      expect(reversed.status).toBe(400);
      expect(reversed.body.error.message).toBe('시작일은 종료일보다 이후일 수 없습니다');
    });

    it('쿼리 파라미터 형식 오류는 400 INVALID_TYPE', async () => {
      for (const query of ['projectId=abc', 'dueDateFrom=20260101&dueDateTo=2026-01-02', 'includeSubtasks=yes']) {
        const res = await browser.get(`/api/tickets?${query}`);
        expect(res.status, query).toBe(400);
        expect(res.body.error.code, query).toBe('INVALID_TYPE');
      }
      const zero = await browser.get('/api/tickets?projectId=0');
      expect(zero.status).toBe(400);
      expect(fieldErrors(zero)).toEqual([['projectId', '프로젝트ID는 1 이상이어야 합니다.']]);
    });

    it('없는 프로젝트, 삭제된 프로젝트는 404', async () => {
      const gone = await seed.project({ deletedAt: new Date() });
      for (const id of [gone.id, 99999]) {
        const res = await browser.get(`/api/tickets?projectId=${id}`);
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
      }
    });
  });

  describe('상세 GET /api/tickets/:id', () => {
    it('이름순 라벨과 서브태스크(위치순), 개수를 내려준다', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, { title: '부모' });
      const s1 = await seed.ticket(p.id, { title: 's1', parentTicketId: parent.id, status: 'DONE', position: 1 });
      const s0 = await seed.ticket(p.id, { title: 's0', parentTicketId: parent.id, status: 'TODO', position: 0 });
      const b = await seedLabel(t, { name: 'b' });
      const a = await seedLabel(t, { name: 'a' });
      await t.db.insert(ticketLabels).values([
        { ticketId: parent.id, labelId: b.id },
        { ticketId: parent.id, labelId: a.id },
      ]);

      const data = (await get(parent.id)).body.data;
      expect(data.labels.map((l: { name: string }) => l.name)).toEqual(['a', 'b']);
      expect(data.subtasks).toEqual([
        { id: s0.id, key: `${p.key}-3`, title: 's0', status: 'TODO', priority: 'MEDIUM', dueDate: null, position: 0 },
        { id: s1.id, key: `${p.key}-2`, title: 's1', status: 'DONE', priority: 'MEDIUM', dueDate: null, position: 1 },
      ]);
      expect(data).toMatchObject({
        subtaskCount: 2,
        doneSubtaskCount: 1,
        parentTicketId: null,
        parentTicketTitle: null,
      });
    });

    it('서브태스크는 부모 정보를 내려주고 subtasks 는 빈 배열', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, { title: '부모' });
      const sub = await seed.ticket(p.id, { parentTicketId: parent.id });
      expect((await get(sub.id)).body.data).toMatchObject({
        parentTicketId: parent.id,
        parentTicketTitle: '부모',
        subtasks: [],
        subtaskCount: 0,
      });
    });

    it('라벨이 없으면 빈 배열', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id);
      expect((await get(ticket.id)).body.data.labels).toEqual([]);
    });

    it('없는 티켓은 404 TICKET_NOT_FOUND, 삭제된 프로젝트의 티켓은 404 PROJECT_NOT_FOUND', async () => {
      const missing = await get(99999);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('TICKET_NOT_FOUND');
      const gone = await seed.project({ deletedAt: new Date() });
      const ticket = await seed.ticket(gone.id);
      const res = await get(ticket.id);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
    });

    it('id 검증: 숫자가 아니면 400 INVALID_TYPE, 0 이하는 400', async () => {
      expect((await browser.get('/api/tickets/abc')).body.error.code).toBe('INVALID_TYPE');
      const zero = await browser.get('/api/tickets/0');
      expect(zero.status).toBe(400);
      expect(fieldErrors(zero)).toEqual([['ticketId', '티켓ID는 1 이상이어야 합니다.']]);
    });
  });

  describe('수정 PATCH /api/tickets/:id', () => {
    it('모든 필드를 바꾸고 현재 값으로 응답한다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const ticket = await seed.ticket(p.id, { title: '이전', status: 'TODO', position: 3 });
      const res = await update(ticket.id, {
        title: '새제목',
        description: '새설명',
        status: 'REVIEW',
        priority: 'URGENT',
        milestoneId: m.id,
        dueDate: '2026-03-01',
        estimatedHours: 4,
        externalRef: '#1',
        labelIds: [],
      });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        id: ticket.id,
        title: '새제목',
        description: '새설명',
        status: 'REVIEW',
        priority: 'URGENT',
        milestoneId: m.id,
        dueDate: '2026-03-01',
        estimatedHours: 4,
        externalRef: '#1',
        position: 0, // 새 컬럼이 비어 있다
      });
    });

    it('상태가 같으면 위치를 유지하고, 바뀌면 새 칸반 컬럼의 맨 끝으로 간다', async () => {
      const p = await seed.project();
      await seed.ticket(p.id, { status: 'DONE', position: 4 });
      const ticket = await seed.ticket(p.id, { status: 'TODO', position: 2 });
      expect((await update(ticket.id, { ...form, title: '그대로' })).body.data.position).toBe(2);
      expect((await update(ticket.id, { ...form, status: 'DONE' })).body.data.position).toBe(5);
    });

    it('서브태스크는 상태가 바뀌어도 위치를 유지한다', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id);
      const sub = await seed.ticket(p.id, { parentTicketId: parent.id, status: 'TODO', position: 6 });
      expect((await update(sub.id, { ...form, status: 'DONE' })).body.data).toMatchObject({
        status: 'DONE',
        position: 6,
      });
    });

    it('폼 전체 교체: 생략한 선택 필드는 지운다 (마일스톤 해제 포함)', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const ticket = await seed.ticket(p.id, {
        milestoneId: m.id,
        description: '설명',
        dueDate: '2026-01-01',
        estimatedHours: 3,
        externalRef: 'x',
      });
      const res = await update(ticket.id, { title: 't', status: 'TODO', priority: 'LOW' });
      expect(res.body.data).toMatchObject({
        milestoneId: null,
        description: null,
        dueDate: null,
        estimatedHours: null,
        externalRef: null,
      });
    });

    describe('라벨 차이 반영', () => {
      it('추가는 요청 - 기존, 삭제는 기존 - 요청', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id);
        const [a, b, c] = [
          await seedLabel(t, { name: 'a' }),
          await seedLabel(t, { name: 'b' }),
          await seedLabel(t, { name: 'c' }),
        ];
        await t.db.insert(ticketLabels).values([
          { ticketId: ticket.id, labelId: a.id },
          { ticketId: ticket.id, labelId: b.id },
        ]);
        const res = await update(ticket.id, { ...form, labelIds: [b.id, c.id, c.id] });
        expect(res.body.data.labels.map((l: { name: string }) => l.name)).toEqual(['b', 'c']);
        const linked = (await t.db.select().from(ticketLabels)).map((x) => x.labelId).sort((x, y) => x - y);
        expect(linked).toEqual([b.id, c.id]);
      });

      it('labelIds 가 null 이거나 비어 있으면 모든 라벨을 지운다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id);
        const a = await seedLabel(t);
        await t.db.insert(ticketLabels).values({ ticketId: ticket.id, labelId: a.id });
        expect((await update(ticket.id, { ...form, labelIds: null })).body.data.labels).toEqual([]);
        await t.db.insert(ticketLabels).values({ ticketId: ticket.id, labelId: a.id });
        expect((await update(ticket.id, { ...form, labelIds: [] })).body.data.labels).toEqual([]);
        expect(await t.db.select().from(ticketLabels)).toEqual([]);
      });

      it('없는 라벨이 있으면 404 이고 아무것도 바꾸지 않는다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id, { title: '원래' });
        const a = await seedLabel(t);
        const res = await update(ticket.id, { ...form, title: '바뀜', labelIds: [a.id, 99999] });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('LABEL_NOT_FOUND');
        expect((await row(ticket.id)).title).toBe('원래');
        expect(await t.db.select().from(ticketLabels)).toEqual([]);
      });
    });

    describe('수정 시각(updated_at)', () => {
      const old = new Date('2025-01-01T00:00:00Z');

      it('바뀐 것이 없으면 갱신하지 않는다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id, { title: '제목', status: 'TODO', priority: 'MEDIUM', updatedAt: old });
        const res = await update(ticket.id, { ...form, title: '제목' });
        expect(res.status).toBe(200);
        expect((await row(ticket.id)).updatedAt).toEqual(old);
        expect(res.body.data.updatedAt).toBe(old.toISOString());
      });

      it('라벨만 바뀌면 갱신한다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id, { title: '제목', status: 'TODO', priority: 'MEDIUM', updatedAt: old });
        const a = await seedLabel(t);
        const res = await update(ticket.id, { ...form, title: '제목', labelIds: [a.id] });
        expect(new Date(res.body.data.updatedAt).getTime()).toBeGreaterThan(old.getTime());
      });

      it('라벨이 그대로면 갱신하지 않는다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id, { title: '제목', status: 'TODO', priority: 'MEDIUM', updatedAt: old });
        const a = await seedLabel(t);
        await t.db.insert(ticketLabels).values({ ticketId: ticket.id, labelId: a.id });
        await update(ticket.id, { ...form, title: '제목', labelIds: [a.id] });
        expect((await row(ticket.id)).updatedAt).toEqual(old);
      });

      it('컬럼이 바뀌면 갱신한다', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id, { title: '제목', status: 'TODO', priority: 'MEDIUM', updatedAt: old });
        const res = await update(ticket.id, { ...form, title: '다른제목' });
        expect(new Date(res.body.data.updatedAt).getTime()).toBeGreaterThan(old.getTime());
      });
    });

    describe('검증', () => {
      it('없는 티켓은 404, 삭제된 프로젝트의 티켓은 404 PROJECT_NOT_FOUND', async () => {
        expect((await update(99999, form)).body.error.code).toBe('TICKET_NOT_FOUND');
        const gone = await seed.project({ deletedAt: new Date() });
        const ticket = await seed.ticket(gone.id);
        expect((await update(ticket.id, form)).body.error.code).toBe('PROJECT_NOT_FOUND');
      });

      it('마일스톤: 없으면 404, 다른 프로젝트면 400, 기간 밖이면 400', async () => {
        const p = await seed.project();
        const other = await seed.project();
        const ticket = await seed.ticket(p.id);
        expect((await update(ticket.id, { ...form, milestoneId: 99999 })).body.error.code).toBe('MILESTONE_NOT_FOUND');
        const foreign = await seed.milestone(other.id);
        expect((await update(ticket.id, { ...form, milestoneId: foreign.id })).status).toBe(400);
        const m = await seed.milestone(p.id, { startDate: '2026-02-01', dueDate: '2026-02-28' });
        expect((await update(ticket.id, { ...form, milestoneId: m.id, dueDate: '2026-03-01' })).status).toBe(400);
        expect((await update(ticket.id, { ...form, milestoneId: m.id, dueDate: '2026-02-10' })).status).toBe(200);
      });

      it('서브태스크 마감일이 부모보다 늦으면 400', async () => {
        const p = await seed.project();
        const parent = await seed.ticket(p.id, { dueDate: '2026-01-10' });
        const sub = await seed.ticket(p.id, { parentTicketId: parent.id });
        const res = await update(sub.id, { ...form, dueDate: '2026-01-11' });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('SUBTASK_DUE_DATE_AFTER_PARENT');
        expect((await update(sub.id, { ...form, dueDate: '2026-01-10' })).status).toBe(200);
      });

      it('부모 마감일을 앞당기면 더 늦은 서브태스크만 같은 날로 당기고 응답에 반영한다', async () => {
        const p = await seed.project();
        const parent = await seed.ticket(p.id, { dueDate: '2026-01-20' });
        const late = await seed.ticket(p.id, { parentTicketId: parent.id, dueDate: '2026-01-18', position: 0 });
        const early = await seed.ticket(p.id, { parentTicketId: parent.id, dueDate: '2026-01-05', position: 1 });
        const none = await seed.ticket(p.id, { parentTicketId: parent.id, position: 2 });
        const res = await update(parent.id, { ...form, dueDate: '2026-01-10' });
        expect(res.body.data.subtasks.map((s: { dueDate: string | null }) => s.dueDate)).toEqual([
          '2026-01-10',
          '2026-01-05',
          null,
        ]);
        expect((await row(late.id)).dueDate).toBe('2026-01-10');
        expect((await row(early.id)).dueDate).toBe('2026-01-05');
        expect((await row(none.id)).dueDate).toBeNull();
      });

      it('길이, 상태, 예상 시간 검증', async () => {
        const p = await seed.project();
        const ticket = await seed.ticket(p.id);
        const bad = await update(ticket.id, { ...form, title: '', estimatedHours: -0.5 });
        expect(fieldErrors(bad)).toEqual([
          ['title', '티켓 제목은 필수입니다'],
          ['estimatedHours', '예상 시간은 0 이상이어야 합니다.'],
        ]);
        expect((await update(ticket.id, { title: 't' })).status).toBe(400); // status, priority 필수
      });
    });

    it('같은 티켓을 동시에 수정해도 모두 성공하고 한 요청의 값이 온전히 남는다', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id);
      const titles = ['A', 'B', 'C', 'D', 'E'];
      const responses = await Promise.all(titles.map((title) => update(ticket.id, { ...form, title })));
      expect(responses.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
      expect(titles).toContain((await row(ticket.id)).title);
    });
  });

  describe('상태 변경 PATCH /api/tickets/:id/status', () => {
    it('204 로 상태만 바꾸고 새 칸반 컬럼의 맨 끝으로 보낸다', async () => {
      const p = await seed.project();
      await seed.ticket(p.id, { status: 'DONE', position: 2 });
      const ticket = await seed.ticket(p.id, { status: 'TODO', position: 9, title: '그대로', priority: 'HIGH' });
      const res = await setStatus(ticket.id, 'DONE');
      expect(res.status).toBe(204);
      expect(res.text).toBe('');
      expect(await row(ticket.id)).toMatchObject({ status: 'DONE', position: 3, title: '그대로', priority: 'HIGH' });
    });

    it('새 컬럼이 비어 있으면 위치 0', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id, { status: 'TODO', position: 5 });
      await setStatus(ticket.id, 'REVIEW');
      expect((await row(ticket.id)).position).toBe(0);
    });

    it('모든 상태를 받는다', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id);
      for (const status of ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']) {
        expect((await setStatus(ticket.id, status)).status, status).toBe(204);
        expect((await row(ticket.id)).status).toBe(status);
      }
    });

    it('같은 상태면 아무것도 바꾸지 않는다 (위치, 수정 시각 유지)', async () => {
      const p = await seed.project();
      const old = new Date('2025-01-01T00:00:00Z');
      const ticket = await seed.ticket(p.id, { status: 'TODO', position: 4, updatedAt: old });
      await setStatus(ticket.id, 'TODO');
      expect(await row(ticket.id)).toMatchObject({ position: 4, updatedAt: old });
    });

    it('서브태스크는 위치를 유지한다', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id);
      await seed.ticket(p.id, { status: 'DONE', position: 9 });
      const sub = await seed.ticket(p.id, { parentTicketId: parent.id, status: 'TODO', position: 3 });
      await setStatus(sub.id, 'DONE');
      expect(await row(sub.id)).toMatchObject({ status: 'DONE', position: 3 });
    });

    it('없는 티켓은 404, 삭제된 프로젝트의 티켓은 404 PROJECT_NOT_FOUND, 알 수 없는 상태는 400', async () => {
      expect((await setStatus(99999, 'DONE')).body.error.code).toBe('TICKET_NOT_FOUND');
      const gone = await seed.project({ deletedAt: new Date() });
      const ticket = await seed.ticket(gone.id);
      expect((await setStatus(ticket.id, 'DONE')).body.error.code).toBe('PROJECT_NOT_FOUND');
      const p = await seed.project();
      const live = await seed.ticket(p.id);
      expect((await setStatus(live.id, 'NOPE')).status).toBe(400);
    });
  });

  describe('마감일 변경 PATCH /api/tickets/:id/due-date', () => {
    it('204 로 마감일만 바꾼다 (null 은 삭제)', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id, { status: 'REVIEW', position: 3, dueDate: '2026-01-01' });
      expect((await setDueDate(ticket.id, '2026-02-01')).status).toBe(204);
      expect(await row(ticket.id)).toMatchObject({ dueDate: '2026-02-01', status: 'REVIEW', position: 3 });
      await setDueDate(ticket.id, null);
      expect((await row(ticket.id)).dueDate).toBeNull();
    });

    it('dueDate 키가 없으면 400 (실수로 마감일을 지우지 않는다)', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id, { dueDate: '2026-01-01' });
      const res = await browser.patch(`/api/tickets/${ticket.id}/due-date`, { body: {} });
      expect(res.status).toBe(400);
      expect((await row(ticket.id)).dueDate).toBe('2026-01-01');
      expect((await setDueDate(ticket.id, '2026-02-30')).status).toBe(400);
    });

    it('서브태스크는 부모 마감일 이내만 허용하고, 부모에 마감일이 없으면 자유', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, { dueDate: '2026-01-10' });
      const sub = await seed.ticket(p.id, { parentTicketId: parent.id });
      const bad = await setDueDate(sub.id, '2026-01-11');
      expect(bad.status).toBe(400);
      expect(bad.body.error.code).toBe('SUBTASK_DUE_DATE_AFTER_PARENT');
      expect((await setDueDate(sub.id, '2026-01-10')).status).toBe(204);

      const free = await seed.ticket(p.id);
      const freeSub = await seed.ticket(p.id, { parentTicketId: free.id });
      expect((await setDueDate(freeSub.id, '2099-01-01')).status).toBe(204);
    });

    it('부모 마감일을 앞당기면 더 늦은 서브태스크만 당기고, 마감일을 지우면 서브태스크는 그대로', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, { dueDate: '2026-01-20' });
      const late = await seed.ticket(p.id, { parentTicketId: parent.id, dueDate: '2026-01-18' });
      const early = await seed.ticket(p.id, { parentTicketId: parent.id, dueDate: '2026-01-05' });
      await setDueDate(parent.id, '2026-01-10');
      expect((await row(late.id)).dueDate).toBe('2026-01-10');
      expect((await row(early.id)).dueDate).toBe('2026-01-05');
      await setDueDate(parent.id, null);
      expect((await row(late.id)).dueDate).toBe('2026-01-10');
    });

    it('마일스톤 기간 밖이면 400, 삭제된 마일스톤이면 검증을 건너뛴다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, { startDate: '2026-02-01', dueDate: '2026-02-28' });
      const ticket = await seed.ticket(p.id, { milestoneId: m.id });
      const bad = await setDueDate(ticket.id, '2026-03-01');
      expect(bad.status).toBe(400);
      expect(bad.body.error.message).toBe('티켓 기간은 마일스톤 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다');
      expect((await setDueDate(ticket.id, '2026-02-10')).status).toBe(204);

      const deleted = await seed.milestone(p.id, {
        startDate: '2026-02-01',
        dueDate: '2026-02-28',
        deletedAt: new Date(),
      });
      const orphan = await seed.ticket(p.id, { milestoneId: deleted.id });
      expect((await setDueDate(orphan.id, '2030-01-01')).status).toBe(204);
    });

    it('없는 티켓은 404, 삭제된 프로젝트의 티켓은 404 PROJECT_NOT_FOUND', async () => {
      expect((await setDueDate(99999, '2026-01-01')).body.error.code).toBe('TICKET_NOT_FOUND');
      const gone = await seed.project({ deletedAt: new Date() });
      const ticket = await seed.ticket(gone.id);
      expect((await setDueDate(ticket.id, '2026-01-01')).body.error.code).toBe('PROJECT_NOT_FOUND');
    });
  });

  describe('삭제 DELETE /api/tickets/:id', () => {
    it('204 로 hard delete 하고 라벨 연결도 지운다', async () => {
      const p = await seed.project();
      const ticket = await seed.ticket(p.id);
      const a = await seedLabel(t);
      await t.db.insert(ticketLabels).values({ ticketId: ticket.id, labelId: a.id });
      const res = await browser.delete(`/api/tickets/${ticket.id}`);
      expect(res.status).toBe(204);
      expect(await row(ticket.id)).toBeUndefined();
      expect(await t.db.select().from(ticketLabels)).toEqual([]);
      expect(await t.pool.query('SELECT 1 FROM labels')).toMatchObject({ rowCount: 1 }); // 라벨은 남는다
    });

    it('부모를 지우면 서브태스크도 함께 지워지고, 서브태스크만 지우면 부모는 그대로', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id);
      const s1 = await seed.ticket(p.id, { parentTicketId: parent.id });
      const s2 = await seed.ticket(p.id, { parentTicketId: parent.id });
      const other = await seed.ticket(p.id);

      await browser.delete(`/api/tickets/${s1.id}`);
      expect(await row(parent.id)).toBeDefined();
      expect(await row(s2.id)).toBeDefined();

      await browser.delete(`/api/tickets/${parent.id}`);
      expect(await row(parent.id)).toBeUndefined();
      expect(await row(s2.id)).toBeUndefined();
      expect(await row(other.id)).toBeDefined();
    });

    it('없는 티켓은 404, 삭제된 프로젝트의 티켓은 404 PROJECT_NOT_FOUND 이고 지워지지 않는다', async () => {
      expect((await browser.delete('/api/tickets/99999')).body.error.code).toBe('TICKET_NOT_FOUND');
      const gone = await seed.project({ deletedAt: new Date() });
      const ticket = await seed.ticket(gone.id);
      expect((await browser.delete(`/api/tickets/${ticket.id}`)).body.error.code).toBe('PROJECT_NOT_FOUND');
      expect(await row(ticket.id)).toBeDefined();
    });
  });

  it('프로젝트를 삭제하면 그 프로젝트의 티켓은 목록, 상세에서 보이지 않는다', async () => {
    const p = await seed.project();
    const ticket = await seed.ticket(p.id);
    expect((await browser.get('/api/tickets')).body.data).toHaveLength(1);
    await browser.delete(`/api/projects/${p.id}`);
    expect((await browser.get('/api/tickets')).body.data).toEqual([]);
    expect((await get(ticket.id)).status).toBe(404);
  });
});
