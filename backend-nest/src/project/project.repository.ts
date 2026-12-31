import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { active } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { projects, type NewProjectRow, type ProjectRow, type ProjectStatus } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** 프로젝트에서 수정할 수 있는 값 (폼 전체 교체) */
export type ProjectChanges = Pick<
  NewProjectRow,
  'name' | 'description' | 'status' | 'startDate' | 'dueDate' | 'repoUrl' | 'repoOwner' | 'repoName'
>;

/** 키는 만들 때만 정한다 */
export type NewProject = ProjectChanges & Pick<NewProjectRow, 'key'>;

/** `projects` 는 soft delete 대상이라 이 클래스에서만 조회한다 (`db/active.ts`) */
@Injectable()
export class ProjectRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(values: NewProject): Promise<ProjectRow> {
    const [row] = await this.db.insert(projects).values(values).returning();
    return row;
  }

  /** 생성일 최신순. 같은 시각이면 나중에 만든 것이 먼저 */
  findAllActive(): Promise<ProjectRow[]> {
    return this.db.select().from(projects).where(active(projects)).orderBy(desc(projects.createdAt), desc(projects.id));
  }

  async findActiveById(id: number): Promise<ProjectRow | undefined> {
    const [row] = await this.db
      .select()
      .from(projects)
      .where(and(eq(projects.id, id), active(projects)));
    return row;
  }

  /** ID 목록으로 한 번에 조회한다 (삭제된 프로젝트는 결과에 없다) */
  findActiveByIds(ids: readonly number[]): Promise<ProjectRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.db
      .select()
      .from(projects)
      .where(and(inArray(projects.id, [...ids]), active(projects)));
  }

  /** @returns 수정된 행. 없거나 삭제된 프로젝트면 undefined */
  async update(id: number, changes: ProjectChanges): Promise<ProjectRow | undefined> {
    const [row] = await this.db
      .update(projects)
      .set(changes)
      .where(and(eq(projects.id, id), active(projects)))
      .returning();
    return row;
  }

  /** soft delete. 하위 데이터(마일스톤, 티켓, 문서)는 그대로 둔다 */
  async softDelete(id: number): Promise<boolean> {
    const deleted = await this.db
      .update(projects)
      .set({ deletedAt: sql`NOW()`, updatedAt: projects.updatedAt })
      .where(and(eq(projects.id, id), active(projects)))
      .returning({ id: projects.id });
    return deleted.length > 0;
  }

  /** 삭제되지 않은 프로젝트 중 해당 상태인 것의 수 */
  async countActiveByStatus(status: ProjectStatus): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(projects)
      .where(and(eq(projects.status, status), active(projects)));
    return row.total;
  }
}
