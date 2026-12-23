import { Injectable } from '@nestjs/common';
import { and, desc, eq, gte, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { expEvents, type ExpEventRow, type ExpSourceType, type NewExpEventRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** EXP 장부. 대상(source_type, source_id)당 1건이며 완료 취소는 삭제가 아니라 `revoked_at` 기록이다 */
@Injectable()
export class ExpEventRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /**
   * 이력을 만든다. 같은 대상의 이력이 이미 있으면 만들지 않는다 (`uk_exp_events_source` 가 최후 방어선).
   * @returns 새로 만든 행. 이미 있으면 undefined
   */
  async insertIfAbsent(values: NewExpEventRow): Promise<ExpEventRow | undefined> {
    const [row] = await this.db
      .insert(expEvents)
      .values(values)
      .onConflictDoNothing({ target: [expEvents.sourceType, expEvents.sourceId] })
      .returning();
    return row;
  }

  /** 회수한다. 이미 회수한 이력이면 최초 회수 시각을 유지한다 */
  async revoke(sourceType: ExpSourceType, sourceId: number, at: Date): Promise<void> {
    await this.db
      .update(expEvents)
      .set({ revokedAt: at })
      .where(and(eq(expEvents.sourceType, sourceType), eq(expEvents.sourceId, sourceId), isNull(expEvents.revokedAt)));
  }

  /** 다시 완료하면 새로 지급하지 않고 되살린다 (금액, 지급 시각, 계정은 그대로) */
  async restore(sourceType: ExpSourceType, sourceId: number): Promise<void> {
    await this.db
      .update(expEvents)
      .set({ revokedAt: null })
      .where(
        and(eq(expEvents.sourceType, sourceType), eq(expEvents.sourceId, sourceId), isNotNull(expEvents.revokedAt)),
      );
  }

  /** 유효한(회수하지 않은) 이력 전체. stats 가 이 한 번의 조회로 계산한다 */
  findActiveByUserId(userId: number): Promise<ExpEventRow[]> {
    return this.db
      .select()
      .from(expEvents)
      .where(and(eq(expEvents.userId, userId), isNull(expEvents.revokedAt)));
  }

  /** 누적 EXP. 소급분을 포함하고 회수분은 뺀다 */
  async sumActiveExp(userId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: sql<number>`COALESCE(SUM(${expEvents.amount}), 0)::int` })
      .from(expEvents)
      .where(and(eq(expEvents.userId, userId), isNull(expEvents.revokedAt)));
    return row.total;
  }

  /** "완료한 날" 판단에 쓰는 시각들. 회수분, 소급분, 마일스톤은 뺀다 */
  async findCompletionTimes(userId: number, from: Date): Promise<Date[]> {
    const rows = await this.db
      .select({ awardedAt: expEvents.awardedAt })
      .from(expEvents)
      .where(
        and(
          eq(expEvents.userId, userId),
          isNull(expEvents.revokedAt),
          eq(expEvents.backfilled, false),
          inArray(expEvents.sourceType, ['TICKET', 'SUBTASK']),
          gte(expEvents.awardedAt, from),
        ),
      );
    return rows.map((row) => row.awardedAt);
  }

  /** 최근 이력(소급분 제외). 회수한 것은 회수 시각 기준으로 위에 올라온다 */
  findRecent(userId: number, limit: number): Promise<ExpEventRow[]> {
    return this.db
      .select()
      .from(expEvents)
      .where(and(eq(expEvents.userId, userId), eq(expEvents.backfilled, false)))
      .orderBy(desc(sql`COALESCE(${expEvents.revokedAt}, ${expEvents.awardedAt})`), desc(expEvents.id))
      .limit(limit);
  }
}
