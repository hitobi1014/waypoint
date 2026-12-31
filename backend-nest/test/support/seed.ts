import type { TestDb } from './test-db.js';
import {
  documents,
  labels,
  milestones,
  projects,
  tickets,
  type MilestoneRow,
  type ProjectRow,
} from '../../src/db/schema/index.js';

type Values<T extends { $inferInsert: unknown }> = T['$inferInsert'];

let keySequence = 0;
/** 겹치지 않는 프로젝트 키 (AAA, AAB, ...) */
export function nextProjectKey(): string {
  const n = keySequence++;
  return [n / 676, n / 26, n].map((x) => String.fromCharCode(65 + (Math.floor(x) % 26))).join('');
}

/** 테스트 데이터를 DB 에 바로 넣는다 (서비스를 거치지 않으므로 검증 규칙을 우회할 수도 있다) */
export function seeder(t: TestDb) {
  return {
    async project(values: Partial<Values<typeof projects>> = {}): Promise<ProjectRow> {
      const [row] = await t.db
        .insert(projects)
        .values({ key: nextProjectKey(), name: '프로젝트', ...values })
        .returning();
      return row;
    },
    async milestone(projectId: number, values: Partial<Values<typeof milestones>> = {}): Promise<MilestoneRow> {
      const [row] = await t.db
        .insert(milestones)
        .values({ projectId, title: '마일스톤', ...values })
        .returning();
      return row;
    },
    async ticket(projectId: number, values: Partial<Values<typeof tickets>> = {}) {
      const [row] = await t.db
        .insert(tickets)
        .values({ projectId, title: '티켓', ...values })
        .returning();
      return row;
    },
    async document(projectId: number, values: Partial<Values<typeof documents>> = {}) {
      const [row] = await t.db
        .insert(documents)
        .values({ projectId, title: '문서', content: '본문', ...values })
        .returning();
      return row;
    },
  };
}

/** 프로젝트와 딸린 데이터, EXP 이력을 모두 비운다 (사용자와 세션은 남겨 로그인을 유지한다) */
export async function clearProjects(t: TestDb): Promise<void> {
  await t.pool.query('TRUNCATE projects, exp_events RESTART IDENTITY CASCADE');
}

export async function seedLabel(t: TestDb, values: Partial<typeof labels.$inferInsert> = {}) {
  const [row] = await t.db
    .insert(labels)
    .values({ name: `label-${Math.random().toString(36).slice(2)}`, color: '#112233', ...values })
    .returning();
  return row;
}
