import { Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { users, type UserRow } from '../db/schema/index.js';
import type { GithubProfile } from './dto/github-profile.js';

@Injectable()
export class UserRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findById(id: number): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByGithubId(githubId: number): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.githubId, githubId));
    return user;
  }

  /** 사용자 행을 잠그고 조회한다 (SELECT ... FOR UPDATE). 같은 계정의 쓰기를 한 줄로 세울 때 쓴다 */
  async findByIdForUpdate(id: number): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).for('update');
    return user;
  }

  async findTestUser(username: string): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.provider, 'TEST'), eq(users.username, username)));
    return user;
  }

  /**
   * GitHub 사용자를 숫자 ID 로 찾아 프로필을 갱신하고, 없으면 만든다 (한 문장이라 동시에 처음 로그인해도 한 행만 생긴다).
   * @returns 사용자 ID
   */
  async upsertGithubUser(profile: GithubProfile, loggedInAt: Date): Promise<number> {
    const [row] = await this.db
      .insert(users)
      .values({
        provider: 'GITHUB',
        githubId: profile.id,
        username: profile.login,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        lastLoginAt: loggedInAt,
      })
      .onConflictDoUpdate({
        target: users.githubId,
        set: {
          username: profile.login,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          lastLoginAt: loggedInAt,
          updatedAt: loggedInAt,
        },
      })
      .returning({ id: users.id });
    return row.id;
  }

  /** 테스트 계정을 만들거나 비밀번호 해시를 갱신한다 */
  async upsertTestUser(username: string, passwordHash: string, now: Date): Promise<void> {
    await this.db
      .insert(users)
      .values({ provider: 'TEST', username, passwordHash })
      .onConflictDoUpdate({
        target: users.username,
        targetWhere: sql`${users.provider} = 'TEST'`,
        set: { passwordHash, updatedAt: now },
      });
  }

  async recordLogin(id: number, loggedInAt: Date): Promise<void> {
    await this.db.update(users).set({ lastLoginAt: loggedInAt }).where(eq(users.id, id));
  }
}
