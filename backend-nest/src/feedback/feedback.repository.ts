import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, gte, lt } from 'drizzle-orm';
import { inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { feedbacks, type FeedbackRow, type FeedbackStatus, type NewFeedbackRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export interface FeedbackPageQuery {
  projectId: number;
  status?: FeedbackStatus;
  /** 이 ID 보다 먼저 받은 의견만 */
  before?: number;
  limit: number;
}

@Injectable()
export class FeedbackRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(values: NewFeedbackRow): Promise<FeedbackRow> {
    const [row] = await this.db.insert(feedbacks).values(values).returning();
    return row;
  }

  async findByClientId(projectId: number, clientId: string): Promise<FeedbackRow | undefined> {
    const [row] = await this.db
      .select()
      .from(feedbacks)
      .where(and(eq(feedbacks.projectId, projectId), eq(feedbacks.clientId, clientId)));
    return row;
  }

  /** 삭제된 프로젝트의 의견은 찾지 않는다 */
  async findById(id: number): Promise<FeedbackRow | undefined> {
    const [row] = await this.db
      .select()
      .from(feedbacks)
      .where(and(eq(feedbacks.id, id), inActiveProject(feedbacks.projectId)));
    return row;
  }

  async lockById(id: number): Promise<FeedbackRow | undefined> {
    const [row] = await this.db
      .select()
      .from(feedbacks)
      .where(and(eq(feedbacks.id, id), inActiveProject(feedbacks.projectId)))
      .for('update');
    return row;
  }

  /** 최근에 받은 것부터 */
  findPage({ projectId, status, before, limit }: FeedbackPageQuery): Promise<FeedbackRow[]> {
    return this.db
      .select()
      .from(feedbacks)
      .where(
        and(
          eq(feedbacks.projectId, projectId),
          status === undefined ? undefined : eq(feedbacks.status, status),
          before === undefined ? undefined : lt(feedbacks.id, before),
        ),
      )
      .orderBy(desc(feedbacks.id))
      .limit(limit);
  }

  countByStatus(projectId: number): Promise<Array<{ status: FeedbackStatus; total: number }>> {
    return this.db
      .select({ status: feedbacks.status, total: count() })
      .from(feedbacks)
      .where(eq(feedbacks.projectId, projectId))
      .groupBy(feedbacks.status);
  }

  /** 새 의견이 있는 프로젝트만. 삭제된 프로젝트는 빠진다 */
  countNewByProject(): Promise<Array<{ projectId: number; total: number }>> {
    return this.db
      .select({ projectId: feedbacks.projectId, total: count() })
      .from(feedbacks)
      .where(and(eq(feedbacks.status, 'NEW'), inActiveProject(feedbacks.projectId)))
      .groupBy(feedbacks.projectId)
      .orderBy(feedbacks.projectId);
  }

  async countByProjectSince(projectId: number, from: Date): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(feedbacks)
      .where(and(eq(feedbacks.projectId, projectId), gte(feedbacks.createdAt, from)));
    return row.total;
  }

  async countBySenderSince(projectId: number, senderHash: string, from: Date): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(feedbacks)
      .where(
        and(eq(feedbacks.projectId, projectId), eq(feedbacks.senderHash, senderHash), gte(feedbacks.createdAt, from)),
      );
    return row.total;
  }

  async update(
    id: number,
    changes: Partial<Pick<FeedbackRow, 'status' | 'photoKey' | 'ticketId'>>,
  ): Promise<FeedbackRow | undefined> {
    const [row] = await this.db.update(feedbacks).set(changes).where(eq(feedbacks.id, id)).returning();
    return row;
  }

  async delete(id: number): Promise<void> {
    await this.db.delete(feedbacks).where(eq(feedbacks.id, id));
  }

  async deleteCreatedBefore(before: Date): Promise<void> {
    await this.db.delete(feedbacks).where(lt(feedbacks.createdAt, before));
  }
}
