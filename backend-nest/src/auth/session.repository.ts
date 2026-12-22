import { Injectable } from '@nestjs/common';
import { and, eq, gt, lt } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { sessions, type SessionRow } from '../db/schema/index.js';

@Injectable()
export class SessionRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(session: { idHash: string; userId: number; now: Date; expiresAt: Date }): Promise<void> {
    await this.db.insert(sessions).values({
      idHash: session.idHash,
      userId: session.userId,
      createdAt: session.now,
      lastAccessedAt: session.now,
      expiresAt: session.expiresAt,
    });
  }

  /** 만료되지 않은 세션 */
  async findActive(idHash: string, now: Date): Promise<SessionRow | undefined> {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.idHash, idHash), gt(sessions.expiresAt, now)));
    return session;
  }

  async touch(idHash: string, now: Date, expiresAt: Date): Promise<void> {
    await this.db.update(sessions).set({ lastAccessedAt: now, expiresAt }).where(eq(sessions.idHash, idHash));
  }

  async delete(idHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.idHash, idHash));
  }

  /** 만료된 세션을 지운다. 로그인할 때 함께 정리한다 */
  async deleteExpired(now: Date): Promise<number> {
    const deleted = await this.db
      .delete(sessions)
      .where(lt(sessions.expiresAt, now))
      .returning({ id: sessions.idHash });
    return deleted.length;
  }
}
