import { Injectable } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import { active } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { documents } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

/** `documents` 는 soft delete 대상이라 이 클래스에서만 조회한다. 문서 도메인(#40)이 이 클래스를 확장한다 */
@Injectable()
export class DocumentRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /** 삭제되지 않은 문서 수 */
  async countActiveByProjectId(projectId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(documents)
      .where(and(eq(documents.projectId, projectId), active(documents)));
    return row.total;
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
