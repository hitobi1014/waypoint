import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isUniqueViolation } from '../src/db/pg-errors.js';
import { expEvents, playerProfiles, projects, users } from '../src/db/schema/index.js';
import { nextProjectKey } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('TransactionManager', () => {
  let t: TestDb;
  let userId: number;

  const projectCount = async () => (await t.db.select().from(projects)).length;

  beforeAll(async () => {
    t = await createTestDb();
    const [user] = await t.db.insert(users).values({ provider: 'GITHUB', githubId: 1, username: 'tester' }).returning();
    userId = user.id;
  });
  afterAll(async () => {
    await t.close();
  });

  it('정상 종료하면 커밋한다', async () => {
    await t.tx.run(async () => {
      await t.tx.current.insert(projects).values({ key: nextProjectKey(), name: 'commit' });
    });
    expect(await projectCount()).toBe(1);
  });

  it('예외가 나면 롤백하고 예외를 그대로 던진다', async () => {
    const before = await projectCount();
    await expect(
      t.tx.run(async () => {
        await t.tx.current.insert(projects).values({ key: nextProjectKey(), name: 'rollback' });
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await projectCount()).toBe(before);
  });

  it('중첩 호출은 바깥 트랜잭션에 참여한다 (바깥이 실패하면 안쪽도 롤백)', async () => {
    const before = await projectCount();
    await expect(
      t.tx.run(async () => {
        await t.tx.current.insert(projects).values({ key: nextProjectKey(), name: 'outer' });
        await t.tx.run(async () => {
          await t.tx.current.insert(projects).values({ key: nextProjectKey(), name: 'inner' });
        });
        throw new Error('outer failed');
      }),
    ).rejects.toThrow('outer failed');
    expect(await projectCount()).toBe(before);
  });

  it('트랜잭션 안에서는 같은 연결을 쓰고, 밖에서는 아니다', async () => {
    expect(t.tx.isActive).toBe(false);
    const outside = t.tx.current;
    await t.tx.run(async () => {
      expect(t.tx.isActive).toBe(true);
      expect(t.tx.current).not.toBe(outside);
      const first = (await t.tx.current.execute<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      await sleep(5);
      const second = (await t.tx.current.execute<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      expect(second).toBe(first);
    });
    expect(t.tx.isActive).toBe(false);
    expect(t.tx.current).toBe(outside);
  });

  it('requireActive(): 트랜잭션 밖에서는 예외 (MANDATORY)', async () => {
    expect(() => t.tx.requireActive()).toThrow('트랜잭션 안에서 호출해야 합니다');
    await t.tx.run(async () => {
      expect(t.tx.requireActive()).toBe(t.tx.current);
    });
  });

  it('동시에 실행해도 트랜잭션이 서로 섞이지 않는다', async () => {
    const names = Array.from({ length: 8 }, (_, i) => `parallel-${i}`);
    await Promise.all(
      names.map((name, i) =>
        t.tx
          .run(async () => {
            await sleep((8 - i) * 3); // 끝나는 순서를 뒤섞는다
            await t.tx.current.insert(projects).values({ key: nextProjectKey(), name });
            if (i % 2 === 1) throw new Error('odd rolls back');
          })
          .catch(() => undefined),
      ),
    );
    const saved = (await t.db.select({ name: projects.name }).from(projects)).map((row) => row.name);
    expect(saved.filter((name) => name.startsWith('parallel-')).sort()).toEqual([
      'parallel-0',
      'parallel-2',
      'parallel-4',
      'parallel-6',
    ]);
  });

  it('readOnly 트랜잭션은 쓰기를 거부한다', async () => {
    await expect(
      t.tx.run(
        async () => {
          await t.tx.current.insert(projects).values({ key: nextProjectKey(), name: 'nope' });
        },
        { readOnly: true },
      ),
    ).rejects.toThrow();
  });

  describe('행 잠금 (SELECT ... FOR UPDATE)', () => {
    const CONCURRENT = 10;

    async function incrementSeenLevel(lock: boolean) {
      await t.tx.run(async () => {
        const query = t.tx.current
          .select({ level: playerProfiles.seenLevel })
          .from(playerProfiles)
          .where(eq(playerProfiles.userId, userId));
        const [row] = await (lock ? query.for('update') : query);
        await sleep(20); // 읽고 쓰는 사이에 다른 요청이 끼어들 틈
        await t.tx.current
          .update(playerProfiles)
          .set({ seenLevel: row.level + 1 })
          .where(eq(playerProfiles.userId, userId));
      });
    }

    const readLevel = async () =>
      (
        await t.db
          .select({ level: playerProfiles.seenLevel })
          .from(playerProfiles)
          .where(eq(playerProfiles.userId, userId))
      )[0].level;

    it('잠그면 동시 요청이 순서대로 처리되어 갱신을 잃지 않는다', async () => {
      await t.db
        .insert(playerProfiles)
        .values({ userId, seenLevel: 1 })
        .onConflictDoUpdate({
          target: playerProfiles.userId,
          set: { seenLevel: 1 },
        });
      await Promise.all(Array.from({ length: CONCURRENT }, () => incrementSeenLevel(true)));
      expect(await readLevel()).toBe(1 + CONCURRENT);
    });

    it('잠그지 않으면 갱신을 잃는다 (잠금이 필요한 이유)', async () => {
      await t.db.update(playerProfiles).set({ seenLevel: 1 }).where(eq(playerProfiles.userId, userId));
      await Promise.all(Array.from({ length: CONCURRENT }, () => incrementSeenLevel(false)));
      expect(await readLevel()).toBeLessThan(1 + CONCURRENT);
    });
  });

  describe('유니크 위반 변환', () => {
    const event = {
      userId: 0,
      sourceType: 'TICKET' as const,
      sourceId: 77,
      title: 't',
      amount: 10,
      awardedAt: new Date(),
    };

    it('같은 원천을 두 번 지급하면 제약 이름으로 식별된다', async () => {
      await t.db.insert(expEvents).values({ ...event, userId });
      const error = await t.db
        .insert(expEvents)
        .values({ ...event, userId })
        .catch((e: unknown) => e);
      expect(isUniqueViolation(error)).toBe(true);
      expect(isUniqueViolation(error, 'uk_exp_events_source')).toBe(true);
      expect(isUniqueViolation(error, 'some_other_constraint')).toBe(false);
    });

    it('유니크 위반이 아닌 에러는 false', async () => {
      const error = await t.db
        .insert(expEvents)
        .values({ ...event, userId, sourceId: 78, amount: 0 })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Error);
      expect(isUniqueViolation(error)).toBe(false);
    });
  });
});
