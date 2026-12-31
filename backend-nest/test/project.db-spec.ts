import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { milestones, projects, tickets } from '../src/db/schema/index.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, nextProjectKey, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';
import { ProjectModule } from '../src/project/project.module.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';

describe('프로젝트 API', () => {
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
    app.clock.set('2026-01-01T00:00:00Z');
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  /** 시각을 옮기고 다시 로그인한다 (세션도 같은 시계를 쓰므로 옮기기 전의 세션은 만료될 수 있다) */
  async function setNow(instant: string) {
    app.clock.set(instant);
    browser = await loginAsTester(app);
  }

  const create = (body: object) => browser.post('/api/projects', { body: { key: nextProjectKey(), ...body } });
  const fieldErrors = (res: { body: { error: { fieldErrors: Array<{ field: string; message: string }> } } }) =>
    res.body.error.fieldErrors.map((e) => [e.field, e.message]);

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/projects')).status).toBe(401);
  });

  describe('생성 POST /api/projects', () => {
    it('모든 필드를 저장하고 201 로 응답한다', async () => {
      const res = await create({
        key: 'PMS',
        name: 'PMS',
        startDate: '2026-01-01',
        dueDate: '2026-12-31',
        description: '설명',
        status: 'ACTIVE',
        repoUrl: 'https://github.com/o/r',
        repoOwner: 'o',
        repoName: 'r',
      });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ success: true });
      expect(res.body.data).toEqual({
        id: expect.any(Number),
        key: 'PMS',
        name: 'PMS',
        startDate: '2026-01-01',
        dueDate: '2026-12-31',
        description: '설명',
        status: 'ACTIVE',
        repoUrl: 'https://github.com/o/r',
        repoOwner: 'o',
        repoName: 'r',
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
        updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      });
      const [row] = await t.db.select().from(projects).where(eq(projects.id, res.body.data.id));
      expect(row.name).toBe('PMS');
    });

    it('이름만 있으면 나머지는 null, 상태는 PLANNING', async () => {
      const res = await create({ name: '최소' });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({
        name: '최소',
        status: 'PLANNING',
        startDate: null,
        dueDate: null,
        description: null,
        repoUrl: null,
        repoOwner: null,
        repoName: null,
      });
    });

    it('키는 필수이고 영문 3글자만 받으며 대문자로 저장한다', async () => {
      expect((await create({ name: 'a', key: ' way ' })).body.data.key).toBe('WAY');
      for (const key of ['', 'WA', 'WAYS', 'WA1', '웨이포', 'W-Y']) {
        const res = await create({ name: 'a', key });
        expect(res.status, key).toBe(400);
        expect(fieldErrors(res)).toEqual([['key', '프로젝트 키는 영문 3글자여야 합니다']]);
      }
      const missing = await create({ name: 'a', key: undefined });
      expect(fieldErrors(missing)).toEqual([['key', '프로젝트 키는 필수입니다']]);
    });

    it('쓰고 있는 키는 409, 삭제한 프로젝트의 키는 다시 쓸 수 있다', async () => {
      const first = await create({ name: 'a', key: 'WAY' });
      const duplicate = await create({ name: 'b', key: 'way' });
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toEqual({
        code: 'PROJECT_KEY_DUPLICATE',
        message: '이미 사용 중인 프로젝트 키입니다: WAY',
      });
      await browser.delete(`/api/projects/${first.body.data.id}`);
      expect((await create({ name: 'b', key: 'WAY' })).status).toBe(201);
    });

    it('수정으로는 키가 바뀌지 않는다', async () => {
      const { id } = (await create({ name: 'a', key: 'WAY' })).body.data;
      const res = await browser.patch(`/api/projects/${id}`, { body: { name: 'b', status: 'ACTIVE', key: 'NEW' } });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ name: 'b', key: 'WAY' });
    });

    it('status 가 null 이어도 PLANNING', async () => {
      expect((await create({ name: 'a', status: null })).body.data.status).toBe('PLANNING');
    });

    it('이름은 앞뒤 공백을 자르지 않고 그대로 저장한다', async () => {
      expect((await create({ name: '  공백  ' })).body.data.name).toBe('  공백  ');
    });

    it('이름이 비었거나 공백뿐이면 400', async () => {
      for (const name of ['', '   ']) {
        const res = await create({ name });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('INVALID_INPUT');
        expect(fieldErrors(res)).toEqual([['name', '프로젝트 이름은 필수입니다']]);
      }
      expect((await create({})).status).toBe(400);
    });

    it('이름 255자는 통과하고 256자는 400 (UTF-16 기준: 이모지는 2자)', async () => {
      expect((await create({ name: 'a'.repeat(255) })).status).toBe(201);
      const tooLong = await create({ name: 'a'.repeat(256) });
      expect(tooLong.status).toBe(400);
      expect(fieldErrors(tooLong)).toEqual([['name', '프로젝트 이름은 255자를 초과할 수 없습니다.']]);

      expect((await create({ name: '😀'.repeat(127) + 'a' })).status).toBe(201); // 255
      expect((await create({ name: '😀'.repeat(128) })).status).toBe(400); // 256
    });

    it('시작일이 종료일보다 늦으면 400, 같은 날은 허용', async () => {
      const bad = await create({ name: 'a', startDate: '2026-02-01', dueDate: '2026-01-01' });
      expect(bad.status).toBe(400);
      expect(fieldErrors(bad)).toEqual([['dateRangeValid', '시작일은 종료일보다 이전이어야 합니다']]);
      expect((await create({ name: 'a', startDate: '2026-01-01', dueDate: '2026-01-01' })).status).toBe(201);
    });

    it('날짜는 yyyy-MM-dd 만 받는다 (시각, 시간대, 없는 날짜는 400)', async () => {
      for (const startDate of ['2026-01-01T00:00:00Z', '2026-02-30', '20260101', '', 20260101]) {
        const res = await create({ name: 'a', startDate });
        expect(res.status, JSON.stringify(startDate)).toBe(400);
      }
    });

    it('설명 5000자 초과, 저장소 정보 길이 초과는 400', async () => {
      expect((await create({ name: 'a', description: 'x'.repeat(5000) })).status).toBe(201);
      const res = await create({
        name: 'a',
        description: 'x'.repeat(5001),
        repoUrl: 'u'.repeat(501),
        repoOwner: 'o'.repeat(256),
        repoName: 'n'.repeat(256),
      });
      expect(res.status).toBe(400);
      expect(fieldErrors(res)).toEqual([
        ['description', '설명은 5000자를 초과할 수 없습니다.'],
        ['repoUrl', 'Repository URL은 500자를 초과할 수 없습니다.'],
        ['repoOwner', 'Repository Owner는 255자를 초과할 수 없습니다.'],
        ['repoName', 'Repository Name은 255자를 초과할 수 없습니다.'],
      ]);
    });

    it('알 수 없는 상태값은 400', async () => {
      expect((await create({ name: 'a', status: 'UNKNOWN' })).status).toBe(400);
    });

    it('CSRF 토큰이 없으면 403', async () => {
      const res = await browser.post('/api/projects', { body: { name: 'a' }, csrf: false });
      expect(res.status).toBe(403);
    });
  });

  describe('목록 GET /api/projects', () => {
    it('프로젝트가 없으면 빈 배열', async () => {
      const res = await browser.get('/api/projects');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });

    it('티켓과 마일스톤이 없으면 0', async () => {
      const p = await seed.project({ name: 'A', status: 'ACTIVE' });
      const res = await browser.get('/api/projects');
      expect(res.body.data).toEqual([
        {
          id: p.id,
          key: p.key,
          name: 'A',
          status: 'ACTIVE',
          updatedAt: p.updatedAt.toISOString(),
          progress: 0,
          milestoneCount: 0,
          ticketCount: 0,
        },
      ]);
    });

    it('생성일 최신순이고, 같은 시각이면 나중에 만든 것이 먼저', async () => {
      const old = await seed.project({ name: '오래됨', createdAt: new Date('2025-01-01T00:00:00Z') });
      const same1 = await seed.project({ name: '같은시각1', createdAt: new Date('2025-06-01T00:00:00Z') });
      const same2 = await seed.project({ name: '같은시각2', createdAt: new Date('2025-06-01T00:00:00Z') });
      const latest = await seed.project({ name: '최신', createdAt: new Date('2025-12-01T00:00:00Z') });
      const ids = (await browser.get('/api/projects')).body.data.map((p: { id: number }) => p.id);
      expect(ids).toEqual([latest.id, same2.id, same1.id, old.id]);
    });

    it('마일스톤 수, 티켓 수, 진행률을 프로젝트별로 집계한다 (서브태스크와 삭제된 마일스톤은 제외)', async () => {
      const a = await seed.project({ name: 'A' });
      const b = await seed.project({ name: 'B' });
      const empty = await seed.project({ name: 'C' });

      await seed.milestone(a.id);
      await seed.milestone(a.id);
      await seed.milestone(a.id, { deletedAt: new Date() });
      await seed.milestone(b.id);

      const parent = await seed.ticket(a.id, { status: 'DONE' });
      await seed.ticket(a.id, { status: 'DONE' });
      await seed.ticket(a.id, { status: 'TODO' });
      await seed.ticket(a.id, { status: 'DONE', parentTicketId: parent.id }); // 서브태스크는 집계에서 제외
      await seed.ticket(b.id, { status: 'BACKLOG' });

      const res = await browser.get('/api/projects');
      const byId = new Map(res.body.data.map((p: { id: number }) => [p.id, p]));
      expect(byId.get(a.id)).toMatchObject({ milestoneCount: 2, ticketCount: 3, progress: 66 }); // 2/3 → 66 (내림)
      expect(byId.get(b.id)).toMatchObject({ milestoneCount: 1, ticketCount: 1, progress: 0 });
      expect(byId.get(empty.id)).toMatchObject({ milestoneCount: 0, ticketCount: 0, progress: 0 });
    });

    it('삭제된 프로젝트는 목록에 없다', async () => {
      await seed.project({ name: '살아있음' });
      await seed.project({ name: '삭제됨', deletedAt: new Date() });
      const names = (await browser.get('/api/projects')).body.data.map((p: { name: string }) => p.name);
      expect(names).toEqual(['살아있음']);
    });
  });

  describe('상세 GET /api/projects/:id', () => {
    it('프로젝트 정보, 통계, 마일스톤, 티켓 요약을 한 번에 내려준다', async () => {
      await setNow('2026-01-10T00:00:00Z'); // 서울 기준 2026-01-10
      const p = await seed.project({
        name: 'PMS',
        description: '설명',
        status: 'ACTIVE',
        startDate: '2026-01-01',
        dueDate: '2026-01-20',
        repoUrl: 'https://github.com/o/r',
        repoOwner: 'o',
        repoName: 'r',
      });
      const m = await seed.milestone(p.id, { title: 'M1', status: 'IN_PROGRESS', dueDate: '2026-01-15' });
      await seed.ticket(p.id, { title: '완료1', status: 'DONE', milestoneId: m.id });
      await seed.ticket(p.id, { title: '완료2', status: 'DONE' });
      await seed.ticket(p.id, { title: '진행', status: 'IN_PROGRESS', milestoneId: m.id });
      await seed.ticket(p.id, { title: '할일', status: 'TODO' });
      await seed.document(p.id);

      const res = await browser.get(`/api/projects/${p.id}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        id: p.id,
        key: p.key,
        name: 'PMS',
        description: '설명',
        status: 'ACTIVE',
        startDate: '2026-01-01',
        dueDate: '2026-01-20',
        repoUrl: 'https://github.com/o/r',
        repoOwner: 'o',
        repoName: 'r',
        statistics: {
          progress: 50,
          totalTickets: 4,
          doneTickets: 2,
          totalMilestones: 1,
          totalDocuments: 1,
          daysUntilDue: 10,
        },
        milestones: [
          {
            id: m.id,
            title: 'M1',
            status: 'IN_PROGRESS',
            startDate: null,
            dueDate: '2026-01-15',
            isOverdue: false,
            totalTickets: 2,
            doneTickets: 1,
          },
        ],
        ticketSummary: {
          statusCounts: { BACKLOG: 0, TODO: 1, IN_PROGRESS: 1, REVIEW: 0, DONE: 2 },
          totalNonDoneTickets: 2,
        },
      });
      expect(
        res.body.data.recentTickets
          .map((x: { title: string }) => x.title)
          .sort((a: string, b: string) => a.localeCompare(b)),
      ).toEqual(['진행', '할일']);
      expect(res.body.data.createdAt).toEqual(expect.any(String));
    });

    it('티켓이 없으면 모든 상태가 0이고 진행률 0', async () => {
      const p = await seed.project();
      const {
        statistics,
        ticketSummary,
        recentTickets,
        milestones: ms,
      } = (await browser.get(`/api/projects/${p.id}`)).body.data;
      expect(statistics).toEqual({
        progress: 0,
        totalTickets: 0,
        doneTickets: 0,
        totalMilestones: 0,
        totalDocuments: 0,
        daysUntilDue: null,
      });
      expect(ticketSummary).toEqual({
        statusCounts: { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, REVIEW: 0, DONE: 0 },
        totalNonDoneTickets: 0,
      });
      expect(recentTickets).toEqual([]);
      expect(ms).toEqual([]);
    });

    it('진행률은 완료 비율의 내림 (1/3 → 33)', async () => {
      const p = await seed.project();
      await seed.ticket(p.id, { status: 'DONE' });
      await seed.ticket(p.id, { status: 'TODO' });
      await seed.ticket(p.id, { status: 'TODO' });
      expect((await browser.get(`/api/projects/${p.id}`)).body.data.statistics.progress).toBe(33);
    });

    it('남은 일수는 서울 시간대의 오늘 기준: 마감 당일 0, 지나면 음수', async () => {
      const p = await seed.project({ dueDate: '2026-01-05' });
      // UTC 로는 아직 1/4 이지만 서울은 1/5 09:00 → 마감 당일
      await setNow('2026-01-04T15:30:00Z');
      expect((await browser.get(`/api/projects/${p.id}`)).body.data.statistics.daysUntilDue).toBe(0);
      await setNow('2026-01-07T00:00:00Z');
      expect((await browser.get(`/api/projects/${p.id}`)).body.data.statistics.daysUntilDue).toBe(-2);
      await setNow('2026-01-04T14:59:00Z'); // 서울 1/4 23:59
      expect((await browser.get(`/api/projects/${p.id}`)).body.data.statistics.daysUntilDue).toBe(1);
    });

    it('마일스톤은 진행 중, 예정, 완료 순 → 마감일 순(없으면 마지막)이고 지연 여부를 계산한다', async () => {
      await setNow('2026-03-01T00:00:00Z');
      const p = await seed.project();
      await seed.milestone(p.id, { title: '완료(지남)', status: 'DONE', dueDate: '2026-01-01' });
      await seed.milestone(p.id, { title: '예정(없음)', status: 'PLANNED' });
      await seed.milestone(p.id, { title: '예정(4월)', status: 'PLANNED', dueDate: '2026-04-01' });
      await seed.milestone(p.id, { title: '진행(지남)', status: 'IN_PROGRESS', dueDate: '2026-02-01' });
      await seed.milestone(p.id, { title: '삭제됨', status: 'IN_PROGRESS', deletedAt: new Date() });

      const ms = (await browser.get(`/api/projects/${p.id}`)).body.data.milestones;
      expect(ms.map((m: { title: string; isOverdue: boolean }) => [m.title, m.isOverdue])).toEqual([
        ['진행(지남)', true],
        ['예정(4월)', false],
        ['예정(없음)', false],
        ['완료(지남)', false], // 완료는 마감일이 지나도 지연이 아니다
      ]);
    });

    it('최근 티켓은 DONE 과 서브태스크를 빼고 수정일 최신순 5개, 더보기용 총 개수는 전체 미완료 수', async () => {
      const p = await seed.project();
      const parent = await seed.ticket(p.id, {
        title: '부모',
        status: 'TODO',
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      });
      for (let i = 1; i <= 6; i++) {
        await seed.ticket(p.id, { title: `t${i}`, status: 'TODO', updatedAt: new Date(`2026-01-0${i + 1}T00:00:00Z`) });
      }
      await seed.ticket(p.id, { title: '완료', status: 'DONE', updatedAt: new Date('2026-02-01T00:00:00Z') });
      await seed.ticket(p.id, {
        title: '서브',
        status: 'TODO',
        parentTicketId: parent.id,
        updatedAt: new Date('2026-02-02T00:00:00Z'),
      });

      const data = (await browser.get(`/api/projects/${p.id}`)).body.data;
      expect(data.recentTickets.map((x: { title: string }) => x.title)).toEqual(['t6', 't5', 't4', 't3', 't2']);
      expect(data.ticketSummary.totalNonDoneTickets).toBe(7); // 부모 + t1~t6
      expect(data.statistics.totalTickets).toBe(8); // 서브태스크 제외
    });

    it('삭제된 문서는 문서 수에 포함하지 않는다', async () => {
      const p = await seed.project();
      await seed.document(p.id);
      await seed.document(p.id, { deletedAt: new Date() });
      expect((await browser.get(`/api/projects/${p.id}`)).body.data.statistics.totalDocuments).toBe(1);
    });

    it('없는 프로젝트, 삭제된 프로젝트는 404', async () => {
      const gone = await seed.project({ deletedAt: new Date() });
      for (const id of [gone.id, 99999]) {
        const res = await browser.get(`/api/projects/${id}`);
        expect(res.status).toBe(404);
        expect(res.body.error).toEqual({ code: 'ENTITY_NOT_FOUND', message: `프로젝트를 찾을 수 없습니다. id=${id}` });
      }
    });

    it('id 가 숫자가 아니면 400', async () => {
      const res = await browser.get('/api/projects/abc');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_TYPE');
    });
  });

  describe('수정 PATCH /api/projects/:id', () => {
    const full = {
      name: '새이름',
      startDate: '2026-02-01',
      dueDate: '2026-03-01',
      description: '새설명',
      status: 'COMPLETED',
      repoUrl: 'https://x/y',
      repoOwner: 'x',
      repoName: 'y',
    };

    it('모든 필드를 바꾼다', async () => {
      const p = await seed.project({ name: '이전', status: 'PLANNING', description: '이전설명' });
      const res = await browser.patch(`/api/projects/${p.id}`, { body: full });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: p.id, ...full });
      const [row] = await t.db.select().from(projects).where(eq(projects.id, p.id));
      expect(row).toMatchObject({ ...full });
      expect(row.updatedAt.getTime()).toBeGreaterThanOrEqual(p.updatedAt.getTime());
    });

    it('폼 전체 교체: 생략한 선택 필드와 null 은 값을 지운다', async () => {
      const p = await seed.project({
        description: '설명',
        startDate: '2026-01-01',
        dueDate: '2026-02-01',
        repoUrl: 'u',
        repoOwner: 'o',
        repoName: 'n',
      });
      const res = await browser.patch(`/api/projects/${p.id}`, {
        body: { name: '이름', status: 'ACTIVE', repoUrl: null },
      });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        name: '이름',
        status: 'ACTIVE',
        description: null,
        startDate: null,
        dueDate: null,
        repoUrl: null,
        repoOwner: null,
        repoName: null,
      });
    });

    it('이름이 없거나 빈 문자열이면 400, 공백뿐인 이름은 통과한다 (기존 서버와 같다)', async () => {
      const p = await seed.project();
      expect((await browser.patch(`/api/projects/${p.id}`, { body: { status: 'ACTIVE' } })).status).toBe(400);
      const empty = await browser.patch(`/api/projects/${p.id}`, { body: { name: '', status: 'ACTIVE' } });
      expect(empty.status).toBe(400);
      expect(fieldErrors(empty)).toEqual([['name', '프로젝트 이름은 1자 이상 255자 이하여야 합니다']]);
      expect((await browser.patch(`/api/projects/${p.id}`, { body: { name: ' ', status: 'ACTIVE' } })).status).toBe(
        200,
      );
    });

    it('status 는 필수', async () => {
      const p = await seed.project();
      expect((await browser.patch(`/api/projects/${p.id}`, { body: { name: 'a' } })).status).toBe(400);
    });

    it('시작일이 종료일보다 늦으면 400 이고 값은 그대로', async () => {
      const p = await seed.project({ name: '원래' });
      const res = await browser.patch(`/api/projects/${p.id}`, {
        body: { name: '바뀜', status: 'ACTIVE', startDate: '2026-02-01', dueDate: '2026-01-01' },
      });
      expect(res.status).toBe(400);
      expect(fieldErrors(res)).toEqual([['dateRangeValid', '시작일은 종료일보다 이전이어야 합니다']]);
      const [row] = await t.db.select().from(projects).where(eq(projects.id, p.id));
      expect(row.name).toBe('원래');
    });

    it('길이 초과 메시지는 수정용 문구', async () => {
      const p = await seed.project();
      const res = await browser.patch(`/api/projects/${p.id}`, {
        body: { name: 'a'.repeat(256), status: 'ACTIVE', description: 'x'.repeat(5001), repoUrl: 'u'.repeat(501) },
      });
      expect(fieldErrors(res)).toEqual([
        ['name', '프로젝트 이름은 1자 이상 255자 이하여야 합니다'],
        ['description', '설명은 5000자 이하여야 합니다'],
        ['repoUrl', 'Repository URL은 500자 이하여야 합니다'],
      ]);
    });

    it('없는 프로젝트와 삭제된 프로젝트는 404', async () => {
      const gone = await seed.project({ deletedAt: new Date() });
      for (const id of [gone.id, 99999]) {
        const res = await browser.patch(`/api/projects/${id}`, { body: full });
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('ENTITY_NOT_FOUND');
      }
    });
  });

  describe('삭제 DELETE /api/projects/:id', () => {
    it('204 로 soft delete 하고 이후 조회, 수정, 목록에서 사라진다', async () => {
      const p = await seed.project();
      const res = await browser.delete(`/api/projects/${p.id}`);
      expect(res.status).toBe(204);
      expect(res.text).toBe('');

      const [row] = await t.db.select().from(projects).where(eq(projects.id, p.id));
      expect(row.deletedAt).toBeInstanceOf(Date); // 행은 남아 있다
      expect((await browser.get(`/api/projects/${p.id}`)).status).toBe(404);
      expect((await browser.patch(`/api/projects/${p.id}`, { body: { name: 'a', status: 'ACTIVE' } })).status).toBe(
        404,
      );
      expect((await browser.get('/api/projects')).body.data).toEqual([]);
    });

    it('수정 시각은 바뀌지 않는다', async () => {
      const p = await seed.project();
      await browser.delete(`/api/projects/${p.id}`);
      const [row] = await t.db.select().from(projects).where(eq(projects.id, p.id));
      expect(row.updatedAt).toEqual(p.updatedAt);
    });

    it('하위 마일스톤과 티켓은 그대로 두고 프로젝트만 숨긴다', async () => {
      const p = await seed.project();
      const m = await seed.milestone(p.id);
      const ticket = await seed.ticket(p.id);
      await browser.delete(`/api/projects/${p.id}`);

      const [milestone] = await t.db.select().from(milestones).where(eq(milestones.id, m.id));
      const [row] = await t.db.select().from(tickets).where(eq(tickets.id, ticket.id));
      expect(milestone.deletedAt).toBeNull();
      expect(row).toBeDefined();
    });

    it('이미 삭제했거나 없는 프로젝트는 404', async () => {
      const p = await seed.project();
      await browser.delete(`/api/projects/${p.id}`);
      expect((await browser.delete(`/api/projects/${p.id}`)).status).toBe(404);
      expect((await browser.delete('/api/projects/99999')).status).toBe(404);
    });
  });
});
