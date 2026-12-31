import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { feedbackChannels, type FeedbackChannelRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

@Injectable()
export class FeedbackChannelRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findByProjectId(projectId: number): Promise<FeedbackChannelRow | undefined> {
    const [row] = await this.db.select().from(feedbackChannels).where(eq(feedbackChannels.projectId, projectId));
    return row;
  }

  /**
   * 의견을 받고 있는 창구를 잠그고 읽는다. 같은 프로젝트의 접수가 한 줄로 서므로 횟수 제한을 정확히 셀 수 있다.
   * 꺼졌거나, 키가 바뀌었거나, 프로젝트가 삭제됐으면 undefined.
   */
  async lockOpenByAccessKey(accessKey: string): Promise<FeedbackChannelRow | undefined> {
    const [row] = await this.db
      .select()
      .from(feedbackChannels)
      .where(
        and(
          eq(feedbackChannels.accessKey, accessKey),
          eq(feedbackChannels.enabled, true),
          inActiveProject(feedbackChannels.projectId),
        ),
      )
      .for('update');
    return row;
  }

  /** 처음 켜면 `newKey` 로 만들고, 이미 있으면 키는 그대로 두고 켜고 끄기만 한다 */
  async upsertEnabled(projectId: number, enabled: boolean, newKey: string): Promise<FeedbackChannelRow> {
    const [row] = await this.db
      .insert(feedbackChannels)
      .values({ projectId, enabled, accessKey: newKey })
      .onConflictDoUpdate({ target: feedbackChannels.projectId, set: { enabled } })
      .returning();
    return row;
  }

  async replaceKey(projectId: number, accessKey: string): Promise<FeedbackChannelRow | undefined> {
    const [row] = await this.db
      .update(feedbackChannels)
      .set({ accessKey })
      .where(eq(feedbackChannels.projectId, projectId))
      .returning();
    return row;
  }
}
