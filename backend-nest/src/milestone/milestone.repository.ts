import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { active } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { milestones, type MilestoneRow, type NewMilestoneRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export type MilestoneChanges = Pick<NewMilestoneRow, 'title' | 'description' | 'startDate' | 'dueDate' | 'status'>;

/** `milestones` 는 soft delete 대상이라 이 클래스에서만 조회한다 (`db/active.ts`) */
@Injectable()
export class MilestoneRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(values: MilestoneChanges & { projectId: number }): Promise<MilestoneRow> {
    const [row] = await this.db.insert(milestones).values(values).returning();
    return row;
  }

  /** 프로젝트의 마일스톤. 순서가 흔들리지 않도록 id 순 */
  findActiveByProjectId(projectId: number): Promise<MilestoneRow[]> {
    return this.db
      .select()
      .from(milestones)
      .where(and(eq(milestones.projectId, projectId), active(milestones)))
      .orderBy(asc(milestones.id));
  }

  async findActiveById(id: number): Promise<MilestoneRow | undefined> {
    const [row] = await this.db
      .select()
      .from(milestones)
      .where(and(eq(milestones.id, id), active(milestones)));
    return row;
  }

  /**
   * 행을 잠그고 조회한다 (SELECT ... FOR UPDATE). 상태를 바꾸는 트랜잭션은 이 메서드로 처음 읽는다.
   * 같은 마일스톤의 다른 요청은 커밋까지 기다렸다가 바뀐 상태를 읽는다.
   */
  async findActiveByIdForUpdate(id: number): Promise<MilestoneRow | undefined> {
    const [row] = await this.db
      .select()
      .from(milestones)
      .where(and(eq(milestones.id, id), active(milestones)))
      .for('update');
    return row;
  }

  /** ID 목록으로 한 번에 조회한다 (삭제된 마일스톤은 결과에 없다) */
  findActiveByIds(ids: readonly number[]): Promise<MilestoneRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.db
      .select()
      .from(milestones)
      .where(and(inArray(milestones.id, [...ids]), active(milestones)));
  }

  /** 프로젝트별 마일스톤 수 (삭제된 마일스톤 제외). 마일스톤이 없는 프로젝트는 결과에 없다 */
  async countByProjectIds(projectIds: number[]): Promise<Map<number, number>> {
    if (projectIds.length === 0) return new Map();
    const rows = await this.db
      .select({ projectId: milestones.projectId, total: count() })
      .from(milestones)
      .where(and(inArray(milestones.projectId, projectIds), active(milestones)))
      .groupBy(milestones.projectId);
    return new Map(rows.map((row) => [row.projectId, row.total]));
  }

  async update(id: number, changes: MilestoneChanges): Promise<MilestoneRow | undefined> {
    const [row] = await this.db
      .update(milestones)
      .set(changes)
      .where(and(eq(milestones.id, id), active(milestones)))
      .returning();
    return row;
  }

  async softDelete(id: number): Promise<boolean> {
    const deleted = await this.db
      .update(milestones)
      .set({ deletedAt: sql`NOW()`, updatedAt: milestones.updatedAt })
      .where(and(eq(milestones.id, id), active(milestones)))
      .returning({ id: milestones.id });
    return deleted.length > 0;
  }
}
