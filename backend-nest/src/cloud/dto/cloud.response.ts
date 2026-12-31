import type { CloudAccountRow, CloudUsageRow } from '../../db/schema/index.js';

export type CloudAccountResponse = Omit<CloudAccountRow, 'createdAt' | 'updatedAt'>;
export type CloudUsageResponse = Omit<CloudUsageRow, 'createdAt' | 'updatedAt'>;

export interface CloudOverviewResponse {
  accounts: CloudAccountResponse[];
  /** 삭제되지 않은 프로젝트의 항목만 */
  usages: CloudUsageResponse[];
}

export const toCloudAccountResponse = ({
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...account
}: CloudAccountRow): CloudAccountResponse => account;

export const toCloudUsageResponse = ({
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...usage
}: CloudUsageRow): CloudUsageResponse => usage;
