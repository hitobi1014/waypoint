import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, gt, gte, inArray, isNull, lte, max, sql, type SQL } from 'drizzle-orm';
import { inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { tickets, type NewTicketRow, type TicketRow, type TicketStatus } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import type { TicketChanges } from './ticket-rules.js';

export interface TicketListFilter {
  projectId?: number;
  dueDateFrom?: string;
  dueDateTo?: string;
  includeSubtasks: boolean;
}

/** 티켓은 hard delete 라 soft delete 조건이 없다. 집계는 `TicketStatsRepository` 가 맡는다 */
@Injectable()
export class TicketRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(values: NewTicketRow): Promise<TicketRow> {
    const [row] = await this.db.insert(tickets).values(values).returning();
    return row;
  }

  async findById(id: number): Promise<TicketRow | undefined> {
    const [row] = await this.db.select().from(tickets).where(eq(tickets.id, id));
    return row;
  }

  /**
   * 행을 잠그고 조회한다 (SELECT ... FOR UPDATE). 상태를 바꾸는 트랜잭션은 이 메서드로 처음 읽는다.
   * 같은 티켓의 다른 요청은 커밋까지 기다렸다가 바뀐 상태를 읽는다.
   */
  async findByIdForUpdate(id: number): Promise<TicketRow | undefined> {
    const [row] = await this.db.select().from(tickets).where(eq(tickets.id, id)).for('update');
    return row;
  }

  findByIds(ids: readonly number[]): Promise<TicketRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.db
      .select()
      .from(tickets)
      .where(inArray(tickets.id, [...ids]));
  }

  /**
   * 목록. 전체 조회(프로젝트 미지정)는 삭제되지 않은 프로젝트의 티켓만 대상이다.
   * 정렬: 기간 지정 시 마감일 > 위치 > id, 전체 조회는 프로젝트 > 상태 > 위치 > id, 프로젝트 지정은 상태 > 위치 > id
   * (상태는 이름의 문자열 순이다).
   */
  findAllForList(filter: TicketListFilter): Promise<TicketRow[]> {
    const where: Array<SQL | undefined> = [
      filter.projectId === undefined ? inActiveProject(tickets.projectId) : eq(tickets.projectId, filter.projectId),
      filter.dueDateFrom === undefined ? undefined : gte(tickets.dueDate, filter.dueDateFrom),
      filter.dueDateTo === undefined ? undefined : lte(tickets.dueDate, filter.dueDateTo),
      filter.includeSubtasks ? undefined : isNull(tickets.parentTicketId),
    ];
    const hasDateFilter = filter.dueDateFrom !== undefined || filter.dueDateTo !== undefined;
    const orderBy = hasDateFilter
      ? [asc(tickets.dueDate), asc(tickets.position), asc(tickets.id)]
      : filter.projectId === undefined
        ? [asc(tickets.projectId), asc(tickets.status), asc(tickets.position), asc(tickets.id)]
        : [asc(tickets.status), asc(tickets.position), asc(tickets.id)];
    return this.db
      .select()
      .from(tickets)
      .where(and(...where))
      .orderBy(...orderBy);
  }

  /** 같은 프로젝트, 상태(칸반 컬럼)의 마지막 위치. 티켓이 없으면 -1. 서브태스크는 칸반 컬럼에 없으므로 제외한다 */
  async findMaxPosition(projectId: number, status: TicketStatus): Promise<number> {
    const [row] = await this.db
      .select({ value: max(tickets.position) })
      .from(tickets)
      .where(and(eq(tickets.projectId, projectId), eq(tickets.status, status), isNull(tickets.parentTicketId)));
    return row.value ?? -1;
  }

  /** 같은 부모의 서브태스크 중 마지막 위치. 서브태스크가 없으면 -1 */
  async findMaxSubtaskPosition(parentTicketId: number): Promise<number> {
    const [row] = await this.db
      .select({ value: max(tickets.position) })
      .from(tickets)
      .where(eq(tickets.parentTicketId, parentTicketId));
    return row.value ?? -1;
  }

  /** 부모의 서브태스크 (위치 > id 순) */
  findSubtasks(parentTicketId: number): Promise<TicketRow[]> {
    return this.db
      .select()
      .from(tickets)
      .where(eq(tickets.parentTicketId, parentTicketId))
      .orderBy(asc(tickets.position), asc(tickets.id));
  }

  /** 부모별 서브태스크 수(전체, 완료). 서브태스크가 없는 부모는 결과에 없다 */
  async countSubtasksByParentIds(parentIds: readonly number[]): Promise<Map<number, { total: number; done: number }>> {
    if (parentIds.length === 0) return new Map();
    const rows = await this.db
      .select({
        parentId: tickets.parentTicketId,
        total: count(),
        done: sql<number>`COUNT(*) FILTER (WHERE ${tickets.status} = 'DONE')::int`,
      })
      .from(tickets)
      .where(inArray(tickets.parentTicketId, [...parentIds]))
      .groupBy(tickets.parentTicketId);
    return new Map(rows.map((row) => [row.parentId!, { total: row.total, done: row.done }]));
  }

  /** 바뀐 컬럼만 UPDATE 한다. `updated_at` 은 자동으로 갱신된다. 바뀐 값이 없으면 호출하지 않는다 */
  async update(id: number, changes: TicketChanges): Promise<void> {
    await this.db.update(tickets).set(changes).where(eq(tickets.id, id));
  }

  /** 티켓 컬럼은 그대로지만 연관 데이터(라벨)가 바뀌었을 때 수정 시각만 갱신한다 */
  async touch(id: number): Promise<void> {
    await this.db
      .update(tickets)
      .set({ updatedAt: sql`NOW()` })
      .where(eq(tickets.id, id));
  }

  /** 부모 마감일보다 늦은 서브태스크의 마감일을 부모 마감일로 당긴다 (마감일이 없거나 이내면 그대로) */
  async clampSubtaskDueDates(parentTicketId: number, parentDueDate: string): Promise<void> {
    await this.db
      .update(tickets)
      .set({ dueDate: parentDueDate })
      .where(and(eq(tickets.parentTicketId, parentTicketId), gt(tickets.dueDate, parentDueDate)));
  }

  /** hard delete. 서브태스크, ticket_labels, activity_logs 는 FK ON DELETE CASCADE 로 함께 지워진다 */
  async delete(id: number): Promise<boolean> {
    const deleted = await this.db.delete(tickets).where(eq(tickets.id, id)).returning({ id: tickets.id });
    return deleted.length > 0;
  }
}
