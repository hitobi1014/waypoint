import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { featureLaunches } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export const WEEKLY_QUEST_FEATURE = 'WEEKLY_QUEST';

/** 기능 출시 시각. 마이그레이션이 한 번 기록하고 애플리케이션은 읽기만 한다 */
@Injectable()
export class FeatureLaunchRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findLaunchedAt(feature: string): Promise<Date | undefined> {
    const [row] = await this.db.select().from(featureLaunches).where(eq(featureLaunches.feature, feature));
    return row?.launchedAt;
  }
}
