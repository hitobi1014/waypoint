import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { documents, milestones, tickets } from '../src/db/schema/index.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('마일스톤 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [ProjectModule, MilestoneModule]);
    browser = await loginAsTester(app);
  });
  afterEach(async () => {
    await clearProjects(t);
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const list = (projectId: number | string) => browser.get(`/api/milestones?projectId=${projectId}`);
  const create = (body: object) => browser.post('/api/milestones', { body });
  const update = (id: number, body: object) => browser.patch(`/api/milestones/${id}`, { body });
  const fieldErrors = (res: { body: { error: { fieldErrors: Array<{ field: string; message: string }> } } }) =>
    res.body.error.fieldErrors.map((e) => [e.field, e.message]);
  const form = { title: '제목', description: null, startDate: null, dueDate: null, status: 'PLANNED' };

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/milestones?projectId=1')).status).toBe(401);
  });

  describe('목록 GET /api/milestones?projectId=', () => {
    it('마일스톤이 없으면 빈 배열', async () => {
      const p = await seed.project();
      const res = await list(p.id);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it('모든 필드와 티켓 수를 내려준다 (티켓이 없으면 0)', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, {
        title: 'M1',
        description: '설명',
        startDate: '2026-01-01',
        dueDate: '2026-01-31',
        status: 'IN_PROGRESS',
      });
      expect((await list(p.id)).body.data).toEqual([
        {
          id: m.id,
          projectId: p.id,
          title: 'M1',
          description: '설명',
          startDate: '2026-01-01',
          dueDate: '2026-01-31',
          status: 'IN_PROGRESS',
          updatedAt: m.updatedAt.toISOString(),
          totalTickets: 0,
          doneTickets: 0,
        },
      ]);
    });

    it('마일스톤별 티켓 수를 집계한다 (서브태스크 제외, 다른 마일스톤과 섞이지 않는다)', async () => {
      const p = await seed.project();
      const a = await seed.milestone(p.id, { title: 'A' });
      const b = await seed.milestone(p.id, { title: 'B' });
      await seed.milestone(p.id, { title: 'C(티켓 없음)' });
      const parent = await seed.ticket(p.id, { milestoneId: a.id, status: 'DONE' });
      await seed.ticket(p.id, { milestoneId: a.id, status: 'TODO' });
      await seed.ticket(p.id, { milestoneId: a.id, status: 'DONE', parentTicketId: parent.id });
      await seed.ticket(p.id, { milestoneId: b.id, status: 'DONE' });
      await seed.ticket(p.id, { status: 'DONE' }); // 마일스톤 없음

      const data = (await list(p.id)).body.data;
      expect(
        data.map((m: { title: string; totalTickets: number; doneTickets: number }) => [
          m.title,
          m.totalTickets,
          m.doneTickets,
        ]),
      ).toEqual([
        ['A', 2, 1],
        ['B', 1, 1],
        ['C(티켓 없음)', 0, 0],
      ]);
    });

    it('id 순으로 내려준다', async () => {
      const p = await seed.project();
      const first = await seed.milestone(p.id, { title: 'z' });
      const second = await seed.milestone(p.id, { title: 'a' });
      expect((await list(p.id)).body.data.map((m: { id: number }) => m.id)).toEqual([first.id, second.id]);
    });

    it('삭제된 마일스톤과 다른 프로젝트의 마일스톤은 없다', async () => {
      const p = await seed.project();
      const other = await seed.project();
      await seed.milestone(p.id, { title: '살아있음' });
      await seed.milestone(p.id, { title: '삭제됨', deletedAt: new Date() });
      await seed.milestone(other.id, { title: '남의 것' });
      expect((await list(p.id)).body.data.map((m: { title: string }) => m.title)).toEqual(['살아있음']);
    });

    it('삭제된 프로젝트의 마일스톤은 404 PROJECT_NOT_FOUND 로 보이지 않는다', async () => {
      const p = await seed.project({ deletedAt: new Date() });
      await seed.milestone(p.id);
      const res = await list(p.id);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
    });

    it('없는 프로젝트도 404', async () => {
      expect((await list(99999)).status).toBe(404);
    });

    it('projectId 가 없거나 숫자가 아니면 400', async () => {
      const missing = await browser.get('/api/milestones');
      expect(missing.status).toBe(400);
      expect(missing.body.error.code).toBe('MISSING_PARAMETER');
      expect((await list('abc')).body.error.code).toBe('INVALID_TYPE');
    });
  });

  describe('생성 POST /api/milestones', () => {
    it('PLANNED 로 만들고 티켓 수 0 으로 201 응답한다', async () => {
      const p = await seed.project();
      const res = await create({
        projectId: p.id,
        title: 'M1',
        description: '설명',
        startDate: '2026-01-01',
        dueDate: '2026-02-01',
      });
      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({
        id: expect.any(Number),
        projectId: p.id,
        title: 'M1',
        description: '설명',
        startDate: '2026-01-01',
        dueDate: '2026-02-01',
        status: 'PLANNED',
        updatedAt: expect.any(String),
        totalTickets: 0,
        doneTickets: 0,
      });
    });

    it('제목만 있어도 만들 수 있다 (나머지는 null)', async () => {
      const p = await seed.project();
      const res = await create({ projectId: p.id, title: 'M' });
      expect(res.body.data).toMatchObject({ description: null, startDate: null, dueDate: null });
    });

    it('시작일만, 종료일만 있어도 된다', async () => {
      const p = await seed.project();
      expect((await create({ projectId: p.id, title: 'a', startDate: '2026-01-01' })).status).toBe(201);
      expect((await create({ projectId: p.id, title: 'b', dueDate: '2026-01-01' })).status).toBe(201);
    });

    it('없는 프로젝트와 삭제된 프로젝트는 404 PROJECT_NOT_FOUND', async () => {
      const gone = await seed.project({ deletedAt: new Date() });
      for (const projectId of [gone.id, 99999]) {
        const res = await create({ projectId, title: 'M' });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
      }
    });

    it('프로젝트 기간을 벗어나면 400, 경계는 허용', async () => {
      const p = await seed.project({ startDate: '2026-02-01', dueDate: '2026-02-28' });
      const early = await create({ projectId: p.id, title: 'M', startDate: '2026-01-31' });
      expect(early.status).toBe(400);
      expect(early.body.error.message).toBe(
        '마일스톤 기간은 프로젝트 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다',
      );
      expect((await create({ projectId: p.id, title: 'M', dueDate: '2026-03-01' })).status).toBe(400);
      expect(
        (await create({ projectId: p.id, title: 'M', startDate: '2026-02-01', dueDate: '2026-02-28' })).status,
      ).toBe(201);
    });

    it('프로젝트에 기간이 없으면 기간 검증을 하지 않는다', async () => {
      const p = await seed.project();
      expect(
        (await create({ projectId: p.id, title: 'M', startDate: '1999-01-01', dueDate: '2999-01-01' })).status,
      ).toBe(201);
    });

    it('검증: 프로젝트ID, 제목, 날짜 순서, 길이', async () => {
      const p = await seed.project();
      const bad = await create({
        projectId: 0,
        title: ' ',
        description: 'x'.repeat(5001),
        startDate: '2026-02-01',
        dueDate: '2026-01-01',
      });
      expect(bad.status).toBe(400);
      expect(fieldErrors(bad)).toEqual([
        ['projectId', '프로젝트ID는 1 이상이어야 합니다.'],
        ['title', '마일스톤 제목은 필수입니다'],
        ['description', '설명은 5000자를 초과할 수 없습니다.'],
        ['dateRangeValid', '시작일은 종료일보다 이전이거나 같아야 합니다'],
      ]);
      const long = await create({ projectId: p.id, title: 'a'.repeat(101) });
      expect(fieldErrors(long)).toEqual([['title', '마일스톤 제목은 100자를 초과할 수 없습니다.']]);
      expect((await create({ projectId: p.id, title: 'a'.repeat(100) })).status).toBe(201);
      expect((await create({ projectId: p.id, startDate: '2026-02-30', title: 'a' })).status).toBe(400);
      expect((await create({ title: 'a' })).status).toBe(400);
    });

    it('시작일과 종료일이 같은 날은 허용', async () => {
      const p = await seed.project();
      expect(
        (await create({ projectId: p.id, title: 'a', startDate: '2026-01-01', dueDate: '2026-01-01' })).status,
      ).toBe(201);
    });

    it('CSRF 토큰이 없으면 403', async () => {
      const p = await seed.project();
      expect(
        (await browser.post('/api/milestones', { body: { projectId: p.id, title: 'a' }, csrf: false })).status,
      ).toBe(403);
    });
  });

  describe('수정 PATCH /api/milestones/:id', () => {
    it('모든 필드를 바꾸고 현재 티켓 수를 응답한다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, { title: '이전', description: '이전설명' });
      await seed.ticket(p.id, { milestoneId: m.id, status: 'DONE' });
      await seed.ticket(p.id, { milestoneId: m.id, status: 'TODO' });

      const res = await update(m.id, {
        title: '새제목',
        description: '새설명',
        startDate: '2026-01-01',
        dueDate: '2026-02-01',
        status: 'IN_PROGRESS',
      });

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        id: m.id,
        projectId: p.id,
        title: '새제목',
        description: '새설명',
        startDate: '2026-01-01',
        dueDate: '2026-02-01',
        status: 'IN_PROGRESS',
        totalTickets: 2,
        doneTickets: 1,
      });
      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(row).toMatchObject({ title: '새제목', status: 'IN_PROGRESS' });
    });

    it('티켓이 없으면 0', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      expect((await update(m.id, form)).body.data).toMatchObject({ totalTickets: 0, doneTickets: 0 });
    });

    it('폼 전체 교체: 생략한 설명과 날짜는 지운다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id, { description: '설명', startDate: '2026-01-01', dueDate: '2026-02-01' });
      const res = await update(m.id, { title: '제목', status: 'DONE' });
      expect(res.body.data).toMatchObject({ description: null, startDate: null, dueDate: null, status: 'DONE' });
    });

    it('소속 프로젝트는 바꿀 수 없다 (본문의 projectId 는 무시)', async () => {
      const p = await seed.project();
      const other = await seed.project();
      const m = await seed.milestone(p.id);
      const res = await update(m.id, { ...form, projectId: other.id });
      expect(res.body.data.projectId).toBe(p.id);
    });

    it('없는 마일스톤과 삭제된 마일스톤은 404 MILESTONE_NOT_FOUND', async () => {
      const p = await seed.project();
      const gone = await seed.milestone(p.id, { deletedAt: new Date() });
      for (const id of [gone.id, 99999]) {
        const res = await update(id, form);
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('MILESTONE_NOT_FOUND');
      }
    });

    it('삭제된 프로젝트의 마일스톤은 404 PROJECT_NOT_FOUND', async () => {
      const p = await seed.project({ deletedAt: new Date() });
      const m = await seed.milestone(p.id, { title: '원래' });
      const res = await update(m.id, form);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(row.title).toBe('원래');
    });

    it('프로젝트 기간을 벗어나면 400 이고 값은 그대로, 경계는 허용', async () => {
      const p = await seed.project({ startDate: '2026-02-01', dueDate: '2026-02-28' });
      const m = await seed.milestone(p.id, { title: '원래' });
      const bad = await update(m.id, { ...form, title: '바뀜', dueDate: '2026-03-01' });
      expect(bad.status).toBe(400);
      expect(bad.body.error.message).toBe('마일스톤 기간은 프로젝트 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다');
      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(row.title).toBe('원래');
      expect((await update(m.id, { ...form, startDate: '2026-02-01', dueDate: '2026-02-28' })).status).toBe(200);
    });

    it('프로젝트에 기간이 없으면 기간 검증을 건너뛴다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      expect((await update(m.id, { ...form, startDate: '1999-01-01', dueDate: '2999-01-01' })).status).toBe(200);
    });

    it('시작일이 종료일보다 늦으면 400', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const res = await update(m.id, { ...form, startDate: '2026-02-01', dueDate: '2026-01-01' });
      expect(res.status).toBe(400);
      expect(fieldErrors(res)).toEqual([['dateRangeValid', '시작일은 종료일보다 이전이거나 같아야 합니다']]);
    });

    it('제목, 상태 검증', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      expect(fieldErrors(await update(m.id, { ...form, title: '' }))).toEqual([
        ['title', '마일스톤 제목은 필수입니다'],
      ]);
      expect((await update(m.id, { ...form, status: 'UNKNOWN' })).status).toBe(400);
      expect((await update(m.id, { title: 'a' })).status).toBe(400); // status 필수
    });

    it('같은 마일스톤을 동시에 수정해도 모두 성공하고 한 요청의 값이 온전히 남는다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const responses = await Promise.all(['A', 'B', 'C', 'D', 'E'].map((title) => update(m.id, { ...form, title })));
      expect(responses.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(['A', 'B', 'C', 'D', 'E']).toContain(row.title);
    });
  });

  describe('삭제 DELETE /api/milestones/:id', () => {
    it('204 로 soft delete 하고 목록에서 사라진다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const res = await browser.delete(`/api/milestones/${m.id}`);
      expect(res.status).toBe(204);
      expect(res.text).toBe('');

      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(row.deletedAt).toBeInstanceOf(Date);
      expect((await list(p.id)).body.data).toEqual([]);
      expect((await update(m.id, form)).status).toBe(404);
    });

    it('문서의 마일스톤 연결을 끊는다 (삭제된 문서 포함, 수정 시각은 그대로)', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const other = await seed.milestone(p.id);
      const doc = await seed.document(p.id, { milestoneId: m.id });
      const deletedDoc = await seed.document(p.id, { milestoneId: m.id, deletedAt: new Date() });
      const otherDoc = await seed.document(p.id, { milestoneId: other.id });

      await browser.delete(`/api/milestones/${m.id}`);

      const rows = await t.db.select().from(documents);
      const byId = new Map(rows.map((row) => [row.id, row]));
      expect(byId.get(doc.id)?.milestoneId).toBeNull();
      expect(byId.get(deletedDoc.id)?.milestoneId).toBeNull();
      expect(byId.get(otherDoc.id)?.milestoneId).toBe(other.id);
      expect(byId.get(doc.id)?.updatedAt).toEqual(doc.updatedAt);
    });

    it('티켓은 그대로 둔다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const ticket = await seed.ticket(p.id, { milestoneId: m.id });
      await browser.delete(`/api/milestones/${m.id}`);
      const [row] = await t.db.select().from(tickets).where(eq(tickets.id, ticket.id));
      expect(row.milestoneId).toBe(m.id);
    });

    it('이미 삭제했거나 없는 마일스톤은 404 MILESTONE_NOT_FOUND', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      await browser.delete(`/api/milestones/${m.id}`);
      for (const id of [m.id, 99999]) {
        const res = await browser.delete(`/api/milestones/${id}`);
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('MILESTONE_NOT_FOUND');
      }
    });

    it('삭제된 프로젝트의 마일스톤은 404 PROJECT_NOT_FOUND 이고 지워지지 않는다', async () => {
      const p = await seed.project({ deletedAt: new Date() });
      const m = await seed.milestone(p.id);
      const res = await browser.delete(`/api/milestones/${m.id}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
      const [row] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      expect(row.deletedAt).toBeNull();
    });
  });

  it('프로젝트를 삭제하면 그 프로젝트의 마일스톤 목록은 404 가 된다', async () => {
    const p = await seed.project();
    await seed.milestone(p.id);
    expect((await list(p.id)).status).toBe(200);
    await browser.delete(`/api/projects/${p.id}`);
    expect((await list(p.id)).status).toBe(404);
  });
});
