import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, sql } from 'drizzle-orm';
import { active, inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { documents, type DocumentRow, type NewDocumentRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** 목록용 컬럼 (본문을 읽지 않는다) */
export type DocumentSummary = Pick<
  DocumentRow,
  'id' | 'projectId' | 'milestoneId' | 'title' | 'pinnedAt' | 'updatedAt'
>;

export type DocumentContent = Pick<NewDocumentRow, 'title' | 'content' | 'milestoneId'>;

/** `documents` 는 soft delete 대상이라 이 클래스에서만 조회한다 (`db/active.ts`) */
@Injectable()
export class DocumentRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async insert(values: DocumentContent & { projectId: number }): Promise<DocumentRow> {
    const [row] = await this.db.insert(documents).values(values).returning();
    return row;
  }

  async findActiveById(id: number): Promise<DocumentRow | undefined> {
    const [row] = await this.db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), active(documents)));
    return row;
  }

  /** 프로젝트의 문서 목록(본문 제외). 고정 문서가 먼저(고정한 순서), 나머지는 최근 수정순 */
  findSummaries(projectId: number, milestoneId?: number): Promise<DocumentSummary[]> {
    return this.db
      .select({
        id: documents.id,
        projectId: documents.projectId,
        milestoneId: documents.milestoneId,
        title: documents.title,
        pinnedAt: documents.pinnedAt,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .where(
        and(
          eq(documents.projectId, projectId),
          active(documents),
          milestoneId === undefined ? undefined : eq(documents.milestoneId, milestoneId),
        ),
      )
      .orderBy(
        sql`CASE WHEN ${documents.pinnedAt} IS NULL THEN 1 ELSE 0 END`,
        asc(documents.pinnedAt),
        desc(documents.updatedAt),
        desc(documents.id),
      );
  }

  /** 삭제되지 않은 문서 수 */
  async countActiveByProjectId(projectId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(documents)
      .where(and(eq(documents.projectId, projectId), active(documents)));
    return row.total;
  }

  /** 화면에서 볼 수 있는 문서 수. 삭제된 문서와 삭제된 프로젝트의 문서는 제외한다 */
  async countInActiveProjects(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(documents)
      .where(and(active(documents), inActiveProject(documents.projectId)));
    return row.total;
  }

  /** `from` 이후에 작성한, 화면에서 볼 수 있는 문서의 작성 시각 */
  async findCreatedTimesInActiveProjects(from: Date): Promise<Date[]> {
    const rows = await this.db
      .select({ createdAt: documents.createdAt })
      .from(documents)
      .where(and(gte(documents.createdAt, from), active(documents), inActiveProject(documents.projectId)));
    return rows.map((row) => row.createdAt);
  }

  /**
   * 내용을 바꾸고 `version` 을 올린다. 읽은 `version` 과 같을 때만 반영한다 (낙관적 락).
   * 같은 문서를 동시에 저장하면 먼저 커밋한 쪽만 반영되고, 나머지는 행 잠금을 기다렸다가 0행이 되어 충돌로 처리된다.
   * @returns 반영된 행. 그 사이 다른 저장이 끼어들었거나 삭제되었으면 undefined
   */
  async updateIfVersion(
    id: number,
    version: number,
    values: DocumentContent,
    updatedAt: Date,
  ): Promise<DocumentRow | undefined> {
    const [row] = await this.db
      .update(documents)
      .set({ ...values, version: sql`${documents.version} + 1`, updatedAt })
      .where(and(eq(documents.id, id), eq(documents.version, version), active(documents)))
      .returning();
    return row;
  }

  // ---------- 아래는 `version` 과 `updated_at` 을 건드리지 않는다 ----------

  /** 이미 고정된 문서는 건드리지 않아 처음 고정한 시각이 남는다 */
  async pin(id: number, pinnedAt: Date): Promise<void> {
    await this.db
      .update(documents)
      .set({ pinnedAt, updatedAt: documents.updatedAt })
      .where(and(eq(documents.id, id), sql`${documents.pinnedAt} IS NULL`));
  }

  async unpin(id: number): Promise<void> {
    await this.db.update(documents).set({ pinnedAt: null, updatedAt: documents.updatedAt }).where(eq(documents.id, id));
  }

  async softDelete(id: number): Promise<boolean> {
    const deleted = await this.db
      .update(documents)
      .set({ deletedAt: sql`NOW()`, updatedAt: documents.updatedAt })
      .where(and(eq(documents.id, id), active(documents)))
      .returning({ id: documents.id });
    return deleted.length > 0;
  }

  /** 삭제된 문서를 되살린다. 삭제되지 않은 문서에는 아무 일도 하지 않는다 */
  async restore(id: number): Promise<void> {
    await this.db
      .update(documents)
      .set({ deletedAt: null, updatedAt: documents.updatedAt })
      .where(and(eq(documents.id, id), sql`${documents.deletedAt} IS NOT NULL`));
  }

  /**
   * 마일스톤 연결을 끊는다. 마일스톤을 soft delete 하면 FK 의 ON DELETE SET NULL 이 동작하지 않으므로 직접 끊는다.
   * 삭제된 문서도 함께 끊어야 복구했을 때 삭제된 마일스톤을 가리키지 않는다. 수정 시각은 바꾸지 않는다.
   */
  async detachMilestone(milestoneId: number): Promise<void> {
    await this.db
      .update(documents)
      .set({ milestoneId: null, updatedAt: documents.updatedAt })
      .where(eq(documents.milestoneId, milestoneId));
  }
}
