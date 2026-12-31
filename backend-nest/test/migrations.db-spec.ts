import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from './support/test-db.js';
import { migrationFiles } from './support/migrations.js';

describe('마이그레이션', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
  });
  afterAll(async () => {
    await t.close();
  });

  it('V1 부터 최신까지 버전이 연속이고 중복이 없다', () => {
    const versions = migrationFiles().map((file) => file.version);
    expect(versions).toEqual(Array.from({ length: versions.length }, (_, i) => i + 1));
  });

  it('템플릿 DB 에 모든 테이블이 만들어졌다', async () => {
    const { rows } = await t.pool.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
    );
    expect(rows.map((row) => row.table_name)).toEqual([
      'activity_logs',
      'cloud_accounts',
      'cloud_usages',
      'document_labels',
      'documents',
      'exp_events',
      'feature_launches',
      'feedback_channels',
      'feedbacks',
      'labels',
      'milestones',
      'player_profiles',
      'project_meta',
      'project_tech_stacks',
      'projects',
      'sessions',
      'ticket_labels',
      'tickets',
      'user_achievements',
      'user_quests',
      'users',
    ]);
  });

  it('V15 가 퀘스트 출시 시각을 기록했다', async () => {
    const { rows } = await t.pool.query(`SELECT feature FROM feature_launches`);
    expect(rows).toEqual([{ feature: 'WEEKLY_QUEST' }]);
  });
});
