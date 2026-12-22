import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { labels, type LabelRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export interface LabelValues {
  name: string;
  color: string;
  description: string | null;
}

@Injectable()
export class LabelRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  findAllOrderByName(): Promise<LabelRow[]> {
    return this.db.select().from(labels).orderBy(asc(labels.name), asc(labels.id));
  }

  async findById(id: number): Promise<LabelRow | undefined> {
    const [row] = await this.db.select().from(labels).where(eq(labels.id, id));
    return row;
  }

  /** ID 목록으로 한 번에 조회한다 (없는 ID 는 결과에 없다) */
  findByIds(ids: readonly number[]): Promise<LabelRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.db
      .select()
      .from(labels)
      .where(inArray(labels.id, [...ids]));
  }

  async existsByName(name: string, exceptId?: number): Promise<boolean> {
    const rows = await this.db
      .select({ id: labels.id })
      .from(labels)
      .where(exceptId === undefined ? eq(labels.name, name) : and(eq(labels.name, name), ne(labels.id, exceptId)))
      .limit(1);
    return rows.length > 0;
  }

  async insert(values: LabelValues): Promise<LabelRow> {
    const [row] = await this.db.insert(labels).values(values).returning();
    return row;
  }

  async update(id: number, values: LabelValues): Promise<LabelRow | undefined> {
    const [row] = await this.db.update(labels).set(values).where(eq(labels.id, id)).returning();
    return row;
  }

  /** hard delete. ticket_labels, document_labels 는 FK ON DELETE CASCADE 로 함께 지워진다 */
  async delete(id: number): Promise<boolean> {
    const deleted = await this.db.delete(labels).where(eq(labels.id, id)).returning({ id: labels.id });
    return deleted.length > 0;
  }
}
