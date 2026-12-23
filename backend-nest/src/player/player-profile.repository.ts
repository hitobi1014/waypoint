import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { playerProfiles, type PlayerProfileRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export interface ProfileChanges {
  mascotName?: string;
  effectsEnabled?: boolean;
  seenLevel?: number;
  /** null 은 해제 */
  titleCode?: string | null;
  headItem?: string | null;
  faceItem?: string | null;
  handItem?: string | null;
  achievementsJudgedAt?: Date;
}

/** 계정별 게임화 설정. 레벨과 EXP 는 여기에 저장하지 않는다. 행이 없는 계정은 기본값을 가진 것으로 본다 */
@Injectable()
export class PlayerProfileRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findByUserId(userId: number): Promise<PlayerProfileRow | undefined> {
    const [row] = await this.db.select().from(playerProfiles).where(eq(playerProfiles.userId, userId));
    return row;
  }

  /** 없을 때만 기본값으로 만든다 */
  async insertIfAbsent(userId: number): Promise<void> {
    await this.db.insert(playerProfiles).values({ userId }).onConflictDoNothing();
  }

  async update(userId: number, changes: ProfileChanges): Promise<void> {
    if (Object.keys(changes).length === 0) return;
    await this.db.update(playerProfiles).set(changes).where(eq(playerProfiles.userId, userId));
  }
}
