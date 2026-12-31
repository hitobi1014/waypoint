import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { active, inActiveMilestone, inActiveProject } from '../src/db/active.js';
import { documents, milestones, projects, tickets } from '../src/db/schema/index.js';
import { nextProjectKey } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('soft delete 조건 조각', () => {
  let t: TestDb;
  let alive: { project: number; milestone: number; document: number; ticket: number };
  let removed: { project: number; milestone: number; document: number; ticket: number };

  async function seed(name: string) {
    const [project] = await t.db.insert(projects).values({ key: nextProjectKey(), name }).returning();
    const [milestone] = await t.db.insert(milestones).values({ projectId: project.id, title: name }).returning();
    const [document] = await t.db
      .insert(documents)
      .values({ projectId: project.id, milestoneId: milestone.id, title: name, content: '본문' })
      .returning();
    const [ticket] = await t.db
      .insert(tickets)
      .values({ projectId: project.id, milestoneId: milestone.id, title: name })
      .returning();
    return { project: project.id, milestone: milestone.id, document: document.id, ticket: ticket.id };
  }

  beforeAll(async () => {
    t = await createTestDb();
    alive = await seed('살아있는 프로젝트');
    removed = await seed('삭제된 프로젝트');
    await t.db.update(projects).set({ deletedAt: new Date() }).where(eq(projects.id, removed.project));
  });
  afterAll(async () => {
    await t.close();
  });

  it('active(): 삭제된 프로젝트를 거른다', async () => {
    const rows = await t.db.select({ id: projects.id }).from(projects).where(active(projects));
    expect(rows.map((row) => row.id)).toEqual([alive.project]);
  });

  it('조각을 쓰지 않으면 삭제된 행도 보인다 (그래서 조각이 필요하다)', async () => {
    const rows = await t.db.select({ id: projects.id }).from(projects);
    expect(rows).toHaveLength(2);
  });

  it('inActiveProject(): 삭제된 프로젝트의 문서, 마일스톤, 티켓을 거른다', async () => {
    const docs = await t.db.select({ id: documents.id }).from(documents).where(inActiveProject(documents.projectId));
    const miles = await t.db
      .select({ id: milestones.id })
      .from(milestones)
      .where(inActiveProject(milestones.projectId));
    const tix = await t.db.select({ id: tickets.id }).from(tickets).where(inActiveProject(tickets.projectId));
    expect(docs.map((row) => row.id)).toEqual([alive.document]);
    expect(miles.map((row) => row.id)).toEqual([alive.milestone]);
    expect(tix.map((row) => row.id)).toEqual([alive.ticket]);
  });

  it('inActiveMilestone(): 삭제된 마일스톤에 속한 문서를 거른다', async () => {
    await t.db.update(milestones).set({ deletedAt: new Date() }).where(eq(milestones.id, alive.milestone));
    try {
      const docs = await t.db
        .select({ id: documents.id })
        .from(documents)
        .where(inActiveMilestone(documents.milestoneId));
      // 삭제된 마일스톤(alive)의 문서는 빠지고, 마일스톤이 멀쩡한 쪽(removed 프로젝트)의 문서만 남는다
      expect(docs.map((row) => row.id)).toEqual([removed.document]);
    } finally {
      await t.db.update(milestones).set({ deletedAt: null }).where(eq(milestones.id, alive.milestone));
    }
  });

  it('여러 조각을 함께 쓴다 (문서: 자기 자신 + 소속 프로젝트)', async () => {
    await t.db.update(documents).set({ deletedAt: new Date() }).where(eq(documents.id, alive.document));
    try {
      const docs = await t.db
        .select({ id: documents.id })
        .from(documents)
        .where(sql`${active(documents)} AND ${inActiveProject(documents.projectId)}`);
      expect(docs).toEqual([]);
    } finally {
      await t.db.update(documents).set({ deletedAt: null }).where(eq(documents.id, alive.document));
    }
  });

  it('복구하면 다시 조회된다', async () => {
    await t.db.update(projects).set({ deletedAt: null }).where(eq(projects.id, removed.project));
    const rows = await t.db.select({ id: projects.id }).from(projects).where(active(projects));
    expect(rows).toHaveLength(2);
    const docs = await t.db.select({ id: documents.id }).from(documents).where(inActiveProject(documents.projectId));
    expect(docs).toHaveLength(2);
  });
});
