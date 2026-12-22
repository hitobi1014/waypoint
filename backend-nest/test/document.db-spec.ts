import pg from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DocumentModule } from '../src/document/document.module.js';
import { LabelModule } from '../src/label/label.module.js';
import { MilestoneModule } from '../src/milestone/milestone.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seedLabel, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('문서 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  let projectId: number;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [ProjectModule, MilestoneModule, LabelModule, DocumentModule]);
    // DB 기본값(NOW())과 앱 시계(Clock)가 같은 시간대에 있어야 정렬, 비교 테스트가 맞는다
    app.clock.set(new Date());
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

  const body = (values: object = {}) => ({
    projectId,
    title: '문서',
    content: '본문',
    milestoneId: null,
    labelIds: [],
    ...values,
  });
  const form = (values: object = {}) => ({
    title: '문서',
    content: '본문',
    milestoneId: null,
    labelIds: [],
    ...values,
  });
  const create = (values: object = {}) => browser.post('/api/documents', { body: body(values) });
  const createId = async (values: object = {}): Promise<number> => (await create(values)).body.data.id;
  const detail = (id: number) => browser.get(`/api/documents/${id}`);
  const list = (query = '') => browser.get(`/api/documents?projectId=${projectId}${query}`);
  const update = (id: number, values: object) => browser.patch(`/api/documents/${id}`, { body: form(values) });
  const ids = (res: { body: { data: Array<{ id: number }> } }) => res.body.data.map((d) => d.id);
  const fieldErrors = (res: { body: { error: { fieldErrors: Array<{ field: string; message: string }> } } }) =>
    res.body.error.fieldErrors.map((e) => [e.field, e.message]);
  /** 앱 시계를 1초 앞으로 보낸다 (수정, 고정 시각이 서로 달라지게 한다) */
  const tick = () => app.clock.set(new Date(app.clock.now().getTime() + 1_000));

  // 각 테스트가 새 프로젝트로 시작한다
  const startProject = async () => {
    projectId = (await seed.project()).id;
  };
  const withProject = (fn: () => Promise<void>) => async () => {
    await startProject();
    await fn();
  };
  const test = (name: string, fn: () => Promise<void>) => it(name, withProject(fn));

  test('로그인하지 않으면 401', async () => {
    expect((await app.browser().get(`/api/documents?projectId=${projectId}`)).status).toBe(401);
    expect((await app.browser().get('/api/documents/1')).status).toBe(401);
  });

  describe('생성과 조회', () => {
    test('201 과 상세 응답. 본문은 원문 그대로이고 목록에는 본문이 없다', async () => {
      const milestone = await seed.milestone(projectId, { title: 'MVP' });
      const label = await seedLabel(t, { name: '기획' });
      const content = '# 제목\n\n  - 들여쓰기  \n<script>&</script> 😀';

      const created = await create({ content, milestoneId: milestone.id, labelIds: [label.id] });
      expect(created.status).toBe(201);
      expect(created.body.data.version).toBe(0);

      const res = await detail(created.body.data.id);
      expect(res.body.data).toMatchObject({
        projectId,
        title: '문서',
        content,
        milestoneId: milestone.id,
        milestoneTitle: 'MVP',
        pinnedAt: null,
        version: 0,
        labels: [{ id: label.id, name: '기획' }],
      });
      expect(Object.keys(res.body.data).sort()).toEqual(
        [
          'content',
          'createdAt',
          'id',
          'labels',
          'milestoneId',
          'milestoneTitle',
          'pinnedAt',
          'projectId',
          'title',
          'updatedAt',
          'version',
        ].sort(),
      );
      expect(Object.keys((await list()).body.data[0]).sort()).toEqual(
        ['id', 'projectId', 'milestoneId', 'milestoneTitle', 'title', 'labels', 'pinnedAt', 'updatedAt'].sort(),
      );
    });

    test('milestoneId, labelIds 를 생략하면 연결 없이 만든다', async () => {
      const res = await browser.post('/api/documents', { body: { projectId, title: '제목', content: '' } });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({ milestoneId: null, labels: [], content: '' });
    });

    test('없거나 삭제된 문서는 404 DOCUMENT_NOT_FOUND', async () => {
      const res = await detail(999);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('DOCUMENT_NOT_FOUND');
    });

    test('없는 프로젝트의 목록, 생성은 404', async () => {
      expect((await browser.get('/api/documents?projectId=999')).status).toBe(404);
      expect((await browser.post('/api/documents', { body: body({ projectId: 999 }) })).status).toBe(404);
    });

    test('목록은 프로젝트와 마일스톤으로 걸러낸다', async () => {
      const milestone = await seed.milestone(projectId);
      const other = await seed.milestone(projectId);
      const inMilestone = await createId({ milestoneId: milestone.id });
      await createId({ milestoneId: other.id });
      await createId();
      const otherProject = (await seed.project()).id;
      await seed.document(otherProject);

      expect((await list()).body.data).toHaveLength(3);
      expect(ids(await list(`&milestoneId=${milestone.id}`))).toEqual([inMilestone]);
    });
  });

  describe('검증', () => {
    test('본문 빈 문자열은 허용, 제목 공백과 길이 초과는 400', async () => {
      expect((await create({ content: '' })).status).toBe(201);
      expect((await create({ title: '가'.repeat(200), content: 'a'.repeat(100_000) })).status).toBe(201);
      expect((await create({ title: '   ' })).status).toBe(400);
      expect((await create({ title: '가'.repeat(201) })).status).toBe(400);
    });

    test('본문 초과는 필드 에러를 내려주고 본문을 되돌려 보내지 않는다', async () => {
      const res = await create({ content: 'a'.repeat(100_001) });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_INPUT');
      expect(fieldErrors(res)).toEqual([['content', '본문은 100000자를 초과할 수 없습니다.']]);
      expect(JSON.stringify(res.body).length).toBeLessThan(1_000);
    });

    test('길이는 UTF-16 코드 유닛 기준이다', async () => {
      expect((await create({ title: '😀'.repeat(100) })).status).toBe(201); // 200 유닛
      expect((await create({ title: '😀'.repeat(101) })).status).toBe(400); // 202 유닛
    });

    test('본문 null, 필드 누락, projectId 0 이하는 400', async () => {
      expect((await create({ content: null })).status).toBe(400);
      expect((await browser.post('/api/documents', { body: { projectId, title: 't' } })).status).toBe(400);
      expect((await create({ projectId: 0 })).status).toBe(400);
      expect((await browser.get('/api/documents?projectId=0')).status).toBe(400);
    });
  });

  describe('수정', () => {
    test('전체 교체하고 version, updatedAt 이 올라가며 응답 version 으로 다시 저장할 수 있다', async () => {
      const milestone = await seed.milestone(projectId);
      const label = await seedLabel(t, { name: '기획' });
      const id = await createId({ milestoneId: milestone.id, labelIds: [label.id] });
      const before = (await detail(id)).body.data;
      tick();

      const first = await update(id, { title: '새 제목', version: 0 });
      expect(first.status).toBe(200);
      expect(first.body.data).toMatchObject({ title: '새 제목', version: 1, milestoneId: null, labels: [] });
      expect(first.body.data.updatedAt).not.toBe(before.updatedAt);
      expect(first.body.data.updatedAt).toBe((await detail(id)).body.data.updatedAt);
      expect(first.body.data.createdAt).toBe(before.createdAt);

      expect((await update(id, { title: '또 수정', version: 1 })).body.data.version).toBe(2);
    });

    test('milestoneId, labelIds 를 생략하면 연결을 해제한다', async () => {
      const milestone = await seed.milestone(projectId);
      const label = await seedLabel(t);
      const id = await createId({ milestoneId: milestone.id, labelIds: [label.id] });
      const res = await browser.patch(`/api/documents/${id}`, { body: { title: 't', content: 'c', version: 0 } });
      expect(res.body.data).toMatchObject({ milestoneId: null, labels: [], version: 1 });
    });

    test('라벨만 바꿔도 version 과 updatedAt 이 올라가고, 아무것도 안 바꾸면 그대로다', async () => {
      const label = await seedLabel(t, { name: '기획' });
      const id = await createId();
      const before = (await detail(id)).body.data;
      tick();

      const labelOnly = await update(id, { labelIds: [label.id], version: 0 });
      expect(labelOnly.body.data.version).toBe(1);
      expect(labelOnly.body.data.updatedAt).not.toBe(before.updatedAt);

      const unchanged = await update(id, { labelIds: [label.id], version: 1 });
      expect(unchanged.body.data.version).toBe(1);
      expect(unchanged.body.data.updatedAt).toBe(labelOnly.body.data.updatedAt);

      expect((await update(id, { version: 1 })).body.data.version).toBe(2); // 라벨 제거
    });

    test('version 이 다르면 409 DOCUMENT_VERSION_CONFLICT 이고 아무것도 바뀌지 않는다', async () => {
      const label = await seedLabel(t);
      const id = await createId();
      await update(id, { title: '먼저 저장', version: 0 });

      const conflict = await update(id, { title: '늦은 저장', labelIds: [label.id], version: 0 });
      expect(conflict.status).toBe(409);
      expect(conflict.body.error.code).toBe('DOCUMENT_VERSION_CONFLICT');
      const after = (await detail(id)).body.data;
      expect(after).toMatchObject({ title: '먼저 저장', labels: [], version: 1 });
    });

    test('version 이 없거나 정수가 아니면 400', async () => {
      const id = await createId();
      const noVersion = await browser.patch(`/api/documents/${id}`, { body: { title: 't', content: '' } });
      expect(noVersion.status).toBe(400);
      expect(fieldErrors(noVersion)).toEqual([['version', 'version은 필수입니다.']]);
      expect((await update(id, { version: 0.5 })).status).toBe(400);
      expect((await update(id, { version: null })).status).toBe(400);
    });

    test('같은 version 으로 동시에 저장하면 하나만 성공하고 나머지는 409 (500 이 아니다)', async () => {
      const label = await seedLabel(t);
      const id = await createId();
      const results = await Promise.all(
        Array.from({ length: 6 }, (_, i) => update(id, { title: `저장 ${i}`, labelIds: [label.id], version: 0 })),
      );
      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([200, 409, 409, 409, 409, 409]);
      const after = (await detail(id)).body.data;
      expect(after.version).toBe(1);
      expect(after.labels).toHaveLength(1);
    });

    test('없는 문서는 404', async () => {
      expect((await update(999, { version: 0 })).status).toBe(404);
    });
  });

  describe('삭제와 복구', () => {
    test('삭제하면 조회되지 않고, 복구하면 라벨과 version 이 그대로 되살아난다', async () => {
      const label = await seedLabel(t, { name: '기획' });
      const id = await createId({ labelIds: [label.id] });
      await update(id, { title: 'v1', labelIds: [label.id], version: 0 });
      const before = (await detail(id)).body.data;

      expect((await browser.delete(`/api/documents/${id}`)).status).toBe(204);
      expect((await detail(id)).status).toBe(404);
      expect((await list()).body.data).toEqual([]);
      expect((await browser.get(`/api/projects/${projectId}`)).body.data.statistics.totalDocuments).toBe(0);

      const restored = await browser.patch(`/api/documents/${id}/restore`);
      expect(restored.status).toBe(200);
      expect(restored.body.data).toMatchObject({ version: 1, labels: [{ name: '기획' }] });
      expect(restored.body.data.updatedAt).toBe(before.updatedAt);
      expect((await browser.get(`/api/projects/${projectId}`)).body.data.statistics.totalDocuments).toBe(1);
    });

    test('이미 살아 있는 문서를 복구해도 성공하고, 없는 문서는 404', async () => {
      const id = await createId();
      expect((await browser.patch(`/api/documents/${id}/restore`)).status).toBe(200);
      expect((await browser.patch('/api/documents/999/restore')).status).toBe(404);
    });

    test('삭제된 문서는 수정, 고정, 다시 삭제할 수 없다', async () => {
      const id = await createId();
      await browser.delete(`/api/documents/${id}`);
      expect((await update(id, { version: 0 })).status).toBe(404);
      expect((await browser.put(`/api/documents/${id}/pin`)).status).toBe(404);
      expect((await browser.delete(`/api/documents/${id}/pin`)).status).toBe(404);
      expect((await browser.delete(`/api/documents/${id}`)).status).toBe(404);
    });
  });

  describe('고정과 정렬', () => {
    test('고정 문서가 고정한 순서로 먼저, 나머지는 최근 수정 순', async () => {
      const a = await createId({ title: 'a' });
      const b = await createId({ title: 'b' });
      const c = await createId({ title: 'c' });
      const d = await createId({ title: 'd' });
      await browser.put(`/api/documents/${c}/pin`);
      tick();
      await browser.put(`/api/documents/${a}/pin`);
      tick();
      await update(b, { title: 'b 수정', version: 0 });

      expect(ids(await list())).toEqual([c, a, b, d]);
    });

    test('고정, 재고정, 해제는 updatedAt 과 version 을 바꾸지 않고 재고정은 pinnedAt 을 유지한다', async () => {
      const id = await createId();
      const { updatedAt } = (await detail(id)).body.data;
      tick();

      const pinned = await browser.put(`/api/documents/${id}/pin`);
      const pinnedAt = pinned.body.data.pinnedAt;
      expect(pinnedAt).not.toBeNull();
      tick();
      const again = await browser.put(`/api/documents/${id}/pin`);
      expect(again.body.data.pinnedAt).toBe(pinnedAt);
      for (const res of [pinned, again]) expect(res.body.data).toMatchObject({ updatedAt, version: 0 });

      // 고정 후에도 같은 version 으로 저장할 수 있고, 저장이 고정을 지우지 않는다
      const edited = await update(id, { title: '수정', version: 0 });
      expect(edited.body.data.pinnedAt).toBe(pinnedAt);

      const unpinned = await browser.delete(`/api/documents/${id}/pin`);
      expect(unpinned.body.data).toMatchObject({ pinnedAt: null, version: 1, updatedAt: edited.body.data.updatedAt });

      tick();
      expect((await browser.put(`/api/documents/${id}/pin`)).body.data.pinnedAt).not.toBe(pinnedAt);
    });
  });

  describe('마일스톤, 라벨, 프로젝트', () => {
    test('다른 프로젝트나 삭제된 마일스톤은 400, 없는 라벨은 404', async () => {
      const other = (await seed.project()).id;
      const foreign = await seed.milestone(other);
      const deleted = await seed.milestone(projectId, { deletedAt: new Date() });
      const id = await createId();

      for (const milestoneId of [foreign.id, deleted.id, 999]) {
        const res = await create({ milestoneId });
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe(
          `같은 프로젝트의 마일스톤만 연결할 수 있습니다. 마일스톤 ID: ${milestoneId}`,
        );
      }
      expect((await update(id, { milestoneId: foreign.id, version: 0 })).status).toBe(400);
      const missingLabel = await create({ labelIds: [999] });
      expect(missingLabel.status).toBe(404);
      expect(missingLabel.body.error.code).toBe('LABEL_NOT_FOUND');
    });

    test('중복된 라벨 ID 는 하나로 합친다', async () => {
      const label = await seedLabel(t);
      const res = await create({ labelIds: [label.id, label.id] });
      expect(res.status).toBe(201);
      expect(res.body.data.labels).toHaveLength(1);
    });

    test('라벨은 이름순으로 내려준다', async () => {
      const b = await seedLabel(t, { name: 'b' });
      const a = await seedLabel(t, { name: 'a' });
      const res = await create({ labelIds: [b.id, a.id] });
      expect(res.body.data.labels.map((l: { name: string }) => l.name)).toEqual(['a', 'b']);
    });

    test('마일스톤을 삭제하면 문서는 남고 연결만 끊기며 version, updatedAt 은 그대로다', async () => {
      const milestone = await seed.milestone(projectId, { title: 'MVP' });
      const kept = await seed.milestone(projectId);
      const id = await createId({ milestoneId: milestone.id });
      const deletedDocument = await createId({ milestoneId: milestone.id });
      await createId({ milestoneId: kept.id });
      await browser.delete(`/api/documents/${deletedDocument}`);
      const before = (await detail(id)).body.data;
      expect(ids(await list(`&milestoneId=${milestone.id}`))).toEqual([id]);
      tick();

      expect((await browser.delete(`/api/milestones/${milestone.id}`)).status).toBe(204);

      const after = (await detail(id)).body.data;
      expect(after).toMatchObject({ milestoneId: null, milestoneTitle: null, version: 0 });
      expect(after.updatedAt).toBe(before.updatedAt);
      expect((await list()).body.data).toHaveLength(2);
      // 삭제 상태였던 문서도 연결이 끊긴다
      const row = await t.pool.query('SELECT milestone_id FROM documents WHERE id = $1', [deletedDocument]);
      expect(row.rows[0].milestone_id).toBeNull();
    });

    test('마일스톤이 삭제된 상태로 남아 있어도 milestoneId 를 내보내지 않는다', async () => {
      const deleted = await seed.milestone(projectId, { deletedAt: new Date() });
      const doc = await seed.document(projectId, { milestoneId: deleted.id });
      expect((await detail(doc.id)).body.data).toMatchObject({ milestoneId: null, milestoneTitle: null });
      expect((await list()).body.data[0]).toMatchObject({ milestoneId: null, milestoneTitle: null });
    });

    test('라벨을 삭제하면 문서 응답에서 빠진다', async () => {
      const removed = await seedLabel(t, { name: '삭제할 라벨' });
      const kept = await seedLabel(t, { name: '남는 라벨' });
      const id = await createId({ labelIds: [removed.id, kept.id] });

      await browser.delete(`/api/labels/${removed.id}`);

      const names = (res: { body: { data: { labels: Array<{ name: string }> } } }) =>
        res.body.data.labels.map((l) => l.name);
      expect(names(await detail(id))).toEqual(['남는 라벨']);
      expect((await list()).body.data[0].labels.map((l: { name: string }) => l.name)).toEqual(['남는 라벨']);
    });

    test('프로젝트를 삭제하면 문서를 조회, 수정, 고정, 삭제, 복구할 수 없다', async () => {
      const id = await createId();
      const deletedDocument = await createId();
      await browser.delete(`/api/documents/${deletedDocument}`);

      await browser.delete(`/api/projects/${projectId}`);

      const statuses = [
        await list(),
        await detail(id),
        await create(),
        await update(id, { version: 0 }),
        await browser.put(`/api/documents/${id}/pin`),
        await browser.delete(`/api/documents/${id}`),
        await browser.patch(`/api/documents/${deletedDocument}/restore`),
      ].map((res) => res.status);
      expect(statuses).toEqual(Array(7).fill(404));
      // 404 로 끝난 복구는 롤백된다
      const row = await t.pool.query('SELECT deleted_at FROM documents WHERE id = $1', [deletedDocument]);
      expect(row.rows[0].deleted_at).not.toBeNull();
    });
  });

  describe('쿼리 수', () => {
    test('목록 조회 쿼리 수는 문서, 라벨, 마일스톤 수와 무관하다', async () => {
      const countQueries = async (): Promise<number> => {
        const spy = vi.spyOn(pg.Client.prototype, 'query');
        try {
          expect((await list()).status).toBe(200);
          return spy.mock.calls.length;
        } finally {
          spy.mockRestore();
        }
      };
      const m0 = await seed.milestone(projectId);
      await createId({ milestoneId: m0.id, labelIds: [(await seedLabel(t)).id] });
      const single = await countQueries();

      for (let i = 0; i < 5; i++) {
        const milestone = await seed.milestone(projectId);
        await createId({ milestoneId: milestone.id, labelIds: [(await seedLabel(t)).id, (await seedLabel(t)).id] });
      }
      expect(await countQueries()).toBe(single);
    });
  });

  it('CSRF 토큰이 없는 쓰기는 403', async () => {
    await startProject();
    expect((await browser.post('/api/documents', { body: body(), csrf: false })).status).toBe(403);
  });
});
