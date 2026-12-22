import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { labels, ticketLabels } from '../src/db/schema/index.js';
import { LabelModule } from '../src/label/label.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seedLabel, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('라벨 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;

  beforeAll(async () => {
    t = await createTestDb();
    app = await createAuthApp(t, {}, undefined, [LabelModule]);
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

  const create = (body: object) => browser.post('/api/labels', { body });
  const update = (id: number, body: object) => browser.patch(`/api/labels/${id}`, { body });
  const fieldErrors = (res: { body: { error: { fieldErrors: Array<{ field: string; message: string }> } } }) =>
    res.body.error.fieldErrors.map((e) => [e.field, e.message]);

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/labels')).status).toBe(401);
  });

  describe('목록', () => {
    it('없으면 빈 배열', async () => {
      expect((await browser.get('/api/labels')).body.data).toEqual([]);
    });

    it('이름순으로 내려준다', async () => {
      await seedLabel(t, { name: 'c' });
      await seedLabel(t, { name: 'a' });
      await seedLabel(t, { name: 'b' });
      const names = (await browser.get('/api/labels')).body.data.map((l: { name: string }) => l.name);
      expect(names).toEqual(['a', 'b', 'c']);
    });
  });

  describe('생성', () => {
    it('저장하고 201 로 응답한다', async () => {
      const res = await create({ name: 'bug', color: '#FF0000', description: '버그' });
      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({ id: expect.any(Number), name: 'bug', color: '#FF0000', description: '버그' });
    });

    it('설명이 없으면 null', async () => {
      expect((await create({ name: 'bug', color: '#ff0000' })).body.data.description).toBeNull();
    });

    it('빈 문자열 설명은 그대로 저장한다', async () => {
      expect((await create({ name: 'bug', color: '#ff0000', description: '' })).body.data.description).toBe('');
    });

    it('이름이 중복이면 409 LABEL_NAME_DUPLICATE', async () => {
      await create({ name: 'bug', color: '#ff0000' });
      const res = await create({ name: 'bug', color: '#00ff00' });
      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({ code: 'LABEL_NAME_DUPLICATE', message: "라벨 이름 'bug'은 이미 존재합니다" });
    });

    it('같은 이름을 동시에 만들어도 하나만 생기고 나머지는 500 이 아니라 409', async () => {
      const responses = await Promise.all(Array.from({ length: 6 }, () => create({ name: 'race', color: '#ff0000' })));
      expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(5);
      expect(await t.db.select().from(labels).where(eq(labels.name, 'race'))).toHaveLength(1);
    });

    it('검증: 이름, 색상 형식, 길이', async () => {
      const bad = await create({ name: ' ', color: 'red', description: 'x'.repeat(256) });
      expect(bad.status).toBe(400);
      expect(fieldErrors(bad)).toEqual([
        ['name', '라벨 이름은 필수입니다'],
        ['color', '색상은 #RRGGBB 형식이어야 합니다.'],
        ['description', '설명은 255자를 초과할 수 없습니다.'],
      ]);
      expect(fieldErrors(await create({ name: 'a'.repeat(101), color: '#abcdef' }))).toEqual([
        ['name', '라벨 이름은 100자를 초과할 수 없습니다.'],
      ]);
      expect((await create({ name: 'a'.repeat(100), color: '#abcdef' })).status).toBe(201);
      expect(fieldErrors(await create({ name: 'a' }))).toEqual([['color', '라벨 색상은 필수입니다']]);
    });
  });

  describe('수정', () => {
    it('모든 필드를 바꾼다', async () => {
      const label = await seedLabel(t, { name: 'old', color: '#000000', description: '설명' });
      const res = await update(label.id, { name: 'new', color: '#ffffff', description: '새설명' });
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ id: label.id, name: 'new', color: '#ffffff', description: '새설명' });
    });

    it('설명을 생략하면 지운다', async () => {
      const label = await seedLabel(t, { description: '설명' });
      expect((await update(label.id, { name: label.name, color: '#ffffff' })).body.data.description).toBeNull();
    });

    it('자기 자신의 이름을 그대로 쓰는 것은 허용, 다른 라벨의 이름은 409', async () => {
      const a = await seedLabel(t, { name: 'a' });
      await seedLabel(t, { name: 'b' });
      expect((await update(a.id, { name: 'a', color: '#ffffff' })).status).toBe(200);
      const res = await update(a.id, { name: 'b', color: '#ffffff' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('LABEL_NAME_DUPLICATE');
    });

    it('없는 라벨은 404 LABEL_NOT_FOUND', async () => {
      const res = await update(99999, { name: 'a', color: '#ffffff' });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('LABEL_NOT_FOUND');
    });
  });

  describe('삭제', () => {
    it('204 로 지우고 티켓과의 연결도 함께 지운다 (티켓은 그대로)', async () => {
      const seed = seeder(t);
      const project = await seed.project();
      const ticket = await seed.ticket(project.id);
      const label = await seedLabel(t);
      await t.db.insert(ticketLabels).values({ ticketId: ticket.id, labelId: label.id });

      const res = await browser.delete(`/api/labels/${label.id}`);
      expect(res.status).toBe(204);
      expect(await t.db.select().from(labels)).toEqual([]);
      expect(await t.db.select().from(ticketLabels)).toEqual([]);
    });

    it('없는 라벨은 404', async () => {
      const res = await browser.delete('/api/labels/99999');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('LABEL_NOT_FOUND');
    });
  });
});
