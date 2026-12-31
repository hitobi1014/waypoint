import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { withDatabase } from './support/db-global-setup.js';
import { migrationFiles } from './support/migrations.js';

const VERSION = 19;

/** V18 까지 적용한 DB 에 데이터를 넣고 V19 를 적용한다 */
describe('프로젝트 키와 티켓 번호 마이그레이션(V19)', () => {
  const name = `m_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
  let admin: pg.Client;
  let db: pg.Client;
  const migrate = async (from: number, to: number) => {
    for (const file of migrationFiles().filter((f) => f.version >= from && f.version <= to)) {
      await db.query(readFileSync(file.path, 'utf8'));
    }
  };

  beforeAll(async () => {
    const adminUrl = inject('pgAdminUrl');
    admin = new pg.Client({ connectionString: adminUrl });
    await admin.connect();
    await admin.query(`CREATE DATABASE ${name}`);
    db = new pg.Client({ connectionString: withDatabase(adminUrl, name) });
    await db.connect();

    await migrate(1, VERSION - 1);
    await db.query(`
      INSERT INTO projects (name, deleted_at) VALUES
        ('waypoint (삭제됨)', NOW()), ('[PMS] waypoint', NULL), ('[악기] 도돌이표', NULL),
        ('[라이프 트래커] 또바기', NULL), ('[헬스] 한세트', NULL), ('[가계부] 예산', NULL),
        ('Waypoint 복사본', NULL), ('그 밖', NULL)`);
    // id: 1, 3, 5 는 프로젝트 2, 나머지는 프로젝트 3. 5 는 1 의 서브태스크
    await db.query(`
      INSERT INTO tickets (project_id, title, parent_ticket_id) VALUES
        (2, 'a', NULL), (3, 'b', NULL), (2, 'c', NULL), (3, 'd', NULL), (2, 'e', 1)`);
    await db.query('DELETE FROM tickets WHERE id = 3');
    await migrate(VERSION, VERSION);
  });
  afterAll(async () => {
    await db.end();
    await admin.query(`DROP DATABASE ${name}`);
    await admin.end();
  });

  it('기존 프로젝트는 정한 키를, 나머지는 겹치지 않는 키를 받는다', async () => {
    const { rows } = await db.query('SELECT key FROM projects ORDER BY id');
    expect(rows.map((row) => row.key)).toEqual(['ZAA', 'WAY', 'DOD', 'TOB', 'SET', 'BUD', 'ZAB', 'ZAC']);
  });

  it('기존 티켓은 서브태스크까지 프로젝트별로 id 순서대로 1번부터 빈 번호 없이 매긴다', async () => {
    const { rows } = await db.query('SELECT title, number FROM tickets ORDER BY id');
    expect(rows).toEqual([
      { title: 'a', number: 1 },
      { title: 'b', number: 1 },
      { title: 'd', number: 2 },
      { title: 'e', number: 2 },
    ]);
  });

  it('번호를 모르는 옛 앱의 INSERT 도 다음 번호를 받는다', async () => {
    const insert = (projectId: number) =>
      db.query('INSERT INTO tickets (project_id, title) VALUES ($1, $2) RETURNING number', [projectId, 'new']);
    expect((await insert(2)).rows).toEqual([{ number: 3 }]);
    expect((await insert(8)).rows).toEqual([{ number: 1 }]);
  });
});
