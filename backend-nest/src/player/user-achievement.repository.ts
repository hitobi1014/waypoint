import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { userAchievements, type UserAchievementRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** 업적 획득 기록 (계정당 업적 하나에 한 행) */
@Injectable()
export class UserAchievementRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /** 획득순 */
  findByUserId(userId: number): Promise<UserAchievementRow[]> {
    return this.db
      .select()
      .from(userAchievements)
      .where(eq(userAchievements.userId, userId))
      .orderBy(asc(userAchievements.earnedAt), asc(userAchievements.id));
  }

  /**
   * 획득을 기록한다. 이미 있으면 만들지 않는다 (`uk_user_achievements_code` 가 중복 지급의 최후 방어선).
   * @returns 새로 만든 행. 이미 있으면 undefined (이때는 보상을 다시 주지 않는다)
   */
  async insertIfAbsent(values: {
    userId: number;
    code: string;
    earnedAt: Date;
    seenAt: Date | null;
  }): Promise<UserAchievementRow | undefined> {
    const [row] = await this.db
      .insert(userAchievements)
      .values(values)
      .onConflictDoNothing({ target: [userAchievements.userId, userAchievements.code] })
      .returning();
    return row;
  }

  /** 보낸 code 중 아직 안 본 것만 확인 처리한다. 이미 본 것과 획득하지 않은 code 는 무시한다 */
  async markSeen(userId: number, codes: readonly string[], at: Date): Promise<void> {
    if (codes.length === 0) return;
    await this.db
      .update(userAchievements)
      .set({ seenAt: at })
      .where(
        and(
          eq(userAchievements.userId, userId),
          inArray(userAchievements.code, [...codes]),
          isNull(userAchievements.seenAt),
        ),
      );
  }
}
