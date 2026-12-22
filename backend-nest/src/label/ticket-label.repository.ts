import { Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { ticketLabels } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

@Injectable()
export class TicketLabelRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findLabelIdsByTicketId(ticketId: number): Promise<number[]> {
    const rows = await this.db
      .select({ labelId: ticketLabels.labelId })
      .from(ticketLabels)
      .where(eq(ticketLabels.ticketId, ticketId));
    return rows.map((row) => row.labelId);
  }

  /** 티켓별 라벨 ID 목록. 라벨이 없는 티켓은 결과에 없다 */
  async findLabelIdsByTicketIds(ticketIds: readonly number[]): Promise<Map<number, number[]>> {
    const result = new Map<number, number[]>();
    if (ticketIds.length === 0) return result;
    const rows = await this.db
      .select({ ticketId: ticketLabels.ticketId, labelId: ticketLabels.labelId })
      .from(ticketLabels)
      .where(inArray(ticketLabels.ticketId, [...ticketIds]));
    for (const row of rows) {
      const ids = result.get(row.ticketId);
      if (ids) ids.push(row.labelId);
      else result.set(row.ticketId, [row.labelId]);
    }
    return result;
  }

  async insertAll(ticketId: number, labelIds: readonly number[]): Promise<void> {
    if (labelIds.length === 0) return;
    await this.db.insert(ticketLabels).values(labelIds.map((labelId) => ({ ticketId, labelId })));
  }

  async deleteAll(ticketId: number, labelIds: readonly number[]): Promise<void> {
    if (labelIds.length === 0) return;
    await this.db
      .delete(ticketLabels)
      .where(and(eq(ticketLabels.ticketId, ticketId), inArray(ticketLabels.labelId, [...labelIds])));
  }
}
