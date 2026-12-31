import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPool } from '../src/db/database.js';
import { documents, projects, tickets } from '../src/db/schema/index.js';
import { nextProjectKey } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('타입 매핑과 연결 설정', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
  });
  afterAll(async () => {
    await t.close();
  });

  it('BIGINT 는 number, TIMESTAMPTZ 는 Date, DATE 는 yyyy-MM-dd 문자열', async () => {
    const [row] = await t.db
      .insert(projects)
      .values({ key: nextProjectKey(), name: 'types', startDate: '2026-10-23', dueDate: '2026-12-31' })
      .returning();
    expect(typeof row.id).toBe('number');
    expect(row.createdAt).toBeInstanceOf(Date);
    expect(row.startDate).toBe('2026-10-23');
    expect(row.dueDate).toBe('2026-12-31');
    expect(row.deletedAt).toBeNull();
    expect(row.status).toBe('PLANNING'); // DB 기본값
  });

  it('DATE 는 서버 시간대와 무관하게 같은 날짜 문자열로 돌아온다', async () => {
    const [row] = await t.db
      .insert(projects)
      .values({ key: nextProjectKey(), name: 'date-roundtrip', dueDate: '2026-03-01' })
      .returning();
    const [read] = await t.db.select({ dueDate: projects.dueDate }).from(projects).where(eq(projects.id, row.id));
    expect(read.dueDate).toBe('2026-03-01');
  });

  it('집계(COUNT, SUM)도 number 로 읽는다', async () => {
    const [{ count }] = await t.db.select({ count: sql<number>`count(*)` }).from(projects);
    expect(typeof count).toBe('number');
    const [{ total }] = await t.db.select({ total: sql<number>`sum(id)` }).from(projects);
    expect(typeof total).toBe('number');
  });

  it('2^31 을 넘는 ID 도 number', async () => {
    const [row] = await t.db
      .insert(projects)
      .values({ key: nextProjectKey(), id: 3_000_000_000, name: 'big id' })
      .returning();
    expect(row.id).toBe(3_000_000_000);
  });

  it('안전한 정수 범위를 넘는 BIGINT 는 조용히 틀린 값을 내지 않고 에러', async () => {
    await expect(t.pool.query('SELECT 9007199254740993::bigint AS v')).rejects.toThrow('안전한 정수 범위');
  });

  it('NUMERIC(10,2) 는 number', async () => {
    const [project] = await t.db.insert(projects).values({ key: nextProjectKey(), name: 'p' }).returning();
    const [ticket] = await t.db
      .insert(tickets)
      .values({ projectId: project.id, title: 't', estimatedHours: 3.5 })
      .returning();
    expect(ticket.estimatedHours).toBe(3.5);
  });

  it('updated_at 은 UPDATE 때 자동으로 갱신되고, 현재 값을 지정하면 유지된다', async () => {
    const [project] = await t.db.insert(projects).values({ key: nextProjectKey(), name: 'audit' }).returning();
    const [doc] = await t.db.insert(documents).values({ projectId: project.id, title: 'd', content: 'c' }).returning();
    await new Promise((resolve) => setTimeout(resolve, 15));

    const [renamed] = await t.db.update(documents).set({ title: 'd2' }).where(eq(documents.id, doc.id)).returning();
    expect(renamed.updatedAt.getTime()).toBeGreaterThan(doc.updatedAt.getTime());

    // 고정(pin)처럼 updated_at 을 건드리지 않는 UPDATE
    const [pinned] = await t.db
      .update(documents)
      .set({ pinnedAt: new Date(), updatedAt: documents.updatedAt })
      .where(eq(documents.id, doc.id))
      .returning();
    expect(pinned.updatedAt.getTime()).toBe(renamed.updatedAt.getTime());
  });

  it('부분 UPDATE 는 지정한 컬럼만 바꾼다 (@DynamicUpdate 대응)', async () => {
    const [project] = await t.db.insert(projects).values({ key: nextProjectKey(), name: 'partial' }).returning();
    const [ticket] = await t.db
      .insert(tickets)
      .values({ projectId: project.id, title: '제목', description: '설명' })
      .returning();
    await t.db.update(tickets).set({ status: 'DONE' }).where(eq(tickets.id, ticket.id));
    const [read] = await t.db.select().from(tickets).where(eq(tickets.id, ticket.id));
    expect(read).toMatchObject({ status: 'DONE', title: '제목', description: '설명' });
  });

  it('statement timeout 을 넘는 쿼리는 DB 가 중단시킨다', async () => {
    const pool = createPool({ DATABASE_URL: t.url, DB_POOL_SIZE: 1, DB_SSL: 'off', DB_STATEMENT_TIMEOUT_MS: 200 });
    try {
      await expect(pool.query('SELECT pg_sleep(2)')).rejects.toMatchObject({ code: '57014' });
    } finally {
      await pool.end();
    }
  });

  it('연결 문자열의 sslmode 는 DB_SSL 설정을 덮어쓰지 않는다', async () => {
    const pool = createPool({
      DATABASE_URL: `${t.url}?sslmode=require`,
      DB_POOL_SIZE: 1,
      DB_SSL: 'off',
      DB_STATEMENT_TIMEOUT_MS: 5000,
    });
    try {
      await expect(pool.query('SELECT 1')).resolves.toBeDefined(); // ssl 를 강제했다면 SSL 미지원 서버라 실패한다
    } finally {
      await pool.end();
    }
  });
});
