import { Injectable } from '@nestjs/common';
import { and, asc, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { userQuests, type UserQuestRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** 주간 퀘스트 달성 기록 (계정, 주, 퀘스트당 한 행) */
@Injectable()
export class UserQuestRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /** `since` 주 이후의 기록과, 그 전이라도 아직 안 본 기록 (달성순) */
  findRecentOrUnseen(userId: number, since: string): Promise<UserQuestRow[]> {
    return this.db
      .select()
      .from(userQuests)
      .where(and(eq(userQuests.userId, userId), or(gte(userQuests.weekStart, since), isNull(userQuests.seenAt))))
      .orderBy(asc(userQuests.completedAt), asc(userQuests.id));
  }

  findSince(userId: number, since: string): Promise<UserQuestRow[]> {
    return this.db
      .select()
      .from(userQuests)
      .where(and(eq(userQuests.userId, userId), gte(userQuests.weekStart, since)));
  }

  /**
   * 달성을 기록한다. 이미 있으면 만들지 않는다 (`uk_user_quests_week_code` 가 중복 지급의 최후 방어선).
   * @returns 새로 만든 행. 이미 있으면 undefined (이때는 보상을 다시 주지 않는다)
   */
  async insertIfAbsent(values: {
    userId: number;
    weekStart: string;
    code: string;
    completedAt: Date;
  }): Promise<UserQuestRow | undefined> {
    const [row] = await this.db
      .insert(userQuests)
      .values(values)
      .onConflictDoNothing({ target: [userQuests.userId, userQuests.weekStart, userQuests.code] })
      .returning();
    return row;
  }

  /** 내 기록 중 안 본 것만 확인 처리한다. 이미 본 것과 남의 id 는 무시한다 */
  async markSeen(userId: number, ids: readonly number[], at: Date): Promise<void> {
    if (ids.length === 0) return;
    await this.db
      .update(userQuests)
      .set({ seenAt: at })
      .where(and(eq(userQuests.userId, userId), inArray(userQuests.id, [...ids]), isNull(userQuests.seenAt)));
  }
}
