import { Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { cloudAccounts, cloudUsages, type CloudAccountRow, type CloudUsageRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import type { CloudAccountRequest, CloudUsageRequest } from './dto/cloud.schema.js';

@Injectable()
export class CloudRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /** 플랫폼 이름순, 같은 플랫폼 안에서는 등록 순 */
  findAccounts(): Promise<CloudAccountRow[]> {
    return this.db
      .select()
      .from(cloudAccounts)
      .orderBy(sql`LOWER(${cloudAccounts.platform}) COLLATE "C"`, asc(cloudAccounts.id));
  }

  /** 계정 행을 잠근다. 계정 삭제와 항목 추가가 겹쳐도 한쪽씩 처리된다 */
  async lockAccount(id: number): Promise<CloudAccountRow | undefined> {
    const [row] = await this.db.select().from(cloudAccounts).where(eq(cloudAccounts.id, id)).for('update');
    return row;
  }

  async insertAccount(values: CloudAccountRequest): Promise<CloudAccountRow> {
    const [row] = await this.db.insert(cloudAccounts).values(values).returning();
    return row;
  }

  async updateAccount(id: number, values: CloudAccountRequest): Promise<CloudAccountRow | undefined> {
    const [row] = await this.db.update(cloudAccounts).set(values).where(eq(cloudAccounts.id, id)).returning();
    return row;
  }

  async deleteAccount(id: number): Promise<void> {
    await this.db.delete(cloudAccounts).where(eq(cloudAccounts.id, id));
  }

  /** 삭제되지 않은 프로젝트의 항목. 등록 순 */
  findActiveUsages(): Promise<CloudUsageRow[]> {
    return this.db
      .select()
      .from(cloudUsages)
      .where(inActiveProject(cloudUsages.projectId))
      .orderBy(asc(cloudUsages.id));
  }

  async findActiveUsage(id: number): Promise<CloudUsageRow | undefined> {
    const [row] = await this.db
      .select()
      .from(cloudUsages)
      .where(and(eq(cloudUsages.id, id), inActiveProject(cloudUsages.projectId)));
    return row;
  }

  countActiveUsagesOf(accountId: number): Promise<number> {
    return this.db.$count(
      cloudUsages,
      and(eq(cloudUsages.accountId, accountId), inActiveProject(cloudUsages.projectId)),
    );
  }

  async insertUsage(values: CloudUsageRequest): Promise<CloudUsageRow> {
    const [row] = await this.db.insert(cloudUsages).values(values).returning();
    return row;
  }

  async updateUsage(id: number, values: CloudUsageRequest): Promise<CloudUsageRow> {
    const [row] = await this.db.update(cloudUsages).set(values).where(eq(cloudUsages.id, id)).returning();
    return row;
  }

  async deleteUsage(id: number): Promise<void> {
    await this.db.delete(cloudUsages).where(eq(cloudUsages.id, id));
  }

  /** 이 계정의 항목을 모두 지운다 (삭제된 프로젝트에 남은 항목 정리용) */
  async deleteUsagesOf(accountId: number): Promise<void> {
    await this.db.delete(cloudUsages).where(eq(cloudUsages.accountId, accountId));
  }
}
