import { Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { documentLabels } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

@Injectable()
export class DocumentLabelRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findLabelIdsByDocumentId(documentId: number): Promise<number[]> {
    const rows = await this.db
      .select({ labelId: documentLabels.labelId })
      .from(documentLabels)
      .where(eq(documentLabels.documentId, documentId));
    return rows.map((row) => row.labelId);
  }

  /** 문서별 라벨 ID 목록. 라벨이 없는 문서는 결과에 없다 */
  async findLabelIdsByDocumentIds(documentIds: readonly number[]): Promise<Map<number, number[]>> {
    const result = new Map<number, number[]>();
    if (documentIds.length === 0) return result;
    const rows = await this.db
      .select({ documentId: documentLabels.documentId, labelId: documentLabels.labelId })
      .from(documentLabels)
      .where(inArray(documentLabels.documentId, [...documentIds]));
    for (const row of rows) {
      const ids = result.get(row.documentId);
      if (ids) ids.push(row.labelId);
      else result.set(row.documentId, [row.labelId]);
    }
    return result;
  }

  async insertAll(documentId: number, labelIds: readonly number[]): Promise<void> {
    if (labelIds.length === 0) return;
    await this.db.insert(documentLabels).values(labelIds.map((labelId) => ({ documentId, labelId })));
  }

  async deleteAll(documentId: number, labelIds: readonly number[]): Promise<void> {
    if (labelIds.length === 0) return;
    await this.db
      .delete(documentLabels)
      .where(and(eq(documentLabels.documentId, documentId), inArray(documentLabels.labelId, [...labelIds])));
  }
}
