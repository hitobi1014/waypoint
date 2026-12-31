import { Injectable } from '@nestjs/common';
import {
  BusinessException,
  DuplicateResourceException,
  EntityNotFoundException,
} from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { isUniqueViolation } from '../db/pg-errors.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { ProjectRepository } from '../project/project.repository.js';
import { CloudRepository } from './cloud.repository.js';
import {
  toCloudAccountResponse,
  toCloudUsageResponse,
  type CloudAccountResponse,
  type CloudOverviewResponse,
  type CloudUsageResponse,
} from './dto/cloud.response.js';
import type { CloudAccountRequest, CloudUsageRequest } from './dto/cloud.schema.js';

const ACCOUNT_UNIQUE_INDEX = 'uk_cloud_accounts_platform_login';

@Injectable()
export class CloudService {
  constructor(
    private readonly cloud: CloudRepository,
    private readonly projects: ProjectRepository,
    private readonly transactions: TransactionManager,
  ) {}

  getOverview(): Promise<CloudOverviewResponse> {
    return this.transactions.run(
      async () => {
        const accounts = await this.cloud.findAccounts();
        const usages = await this.cloud.findActiveUsages();
        return { accounts: accounts.map(toCloudAccountResponse), usages: usages.map(toCloudUsageResponse) };
      },
      { readOnly: true },
    );
  }

  createAccount(request: CloudAccountRequest): Promise<CloudAccountResponse> {
    return this.asDuplicate(request, () =>
      this.transactions.run(async () => toCloudAccountResponse(await this.cloud.insertAccount(request))),
    );
  }

  updateAccount(id: number, request: CloudAccountRequest): Promise<CloudAccountResponse> {
    return this.asDuplicate(request, () =>
      this.transactions.run(async () => {
        const account = await this.cloud.updateAccount(id, request);
        if (!account) throw EntityNotFoundException.cloudAccount(id);
        return toCloudAccountResponse(account);
      }),
    );
  }

  /** 쓰는 프로젝트가 있으면 지우지 않는다. 삭제된 프로젝트에 남은 항목은 함께 지운다 */
  deleteAccount(id: number): Promise<void> {
    return this.transactions.run(async () => {
      await this.requireAccount(id);
      if ((await this.cloud.countActiveUsagesOf(id)) > 0) throw new BusinessException(ErrorCode.CLOUD_ACCOUNT_IN_USE);
      await this.cloud.deleteUsagesOf(id);
      await this.cloud.deleteAccount(id);
    });
  }

  createUsage(request: CloudUsageRequest): Promise<CloudUsageResponse> {
    return this.transactions.run(async () => {
      await this.requireReferences(request);
      return toCloudUsageResponse(await this.cloud.insertUsage(request));
    });
  }

  updateUsage(id: number, request: CloudUsageRequest): Promise<CloudUsageResponse> {
    return this.transactions.run(async () => {
      await this.requireUsage(id);
      await this.requireReferences(request);
      return toCloudUsageResponse(await this.cloud.updateUsage(id, request));
    });
  }

  deleteUsage(id: number): Promise<void> {
    return this.transactions.run(async () => {
      await this.requireUsage(id);
      await this.cloud.deleteUsage(id);
    });
  }

  private async requireReferences({ projectId, accountId }: CloudUsageRequest): Promise<void> {
    if (!(await this.projects.findActiveById(projectId))) throw EntityNotFoundException.project(projectId);
    await this.requireAccount(accountId);
  }

  private async requireAccount(id: number): Promise<void> {
    if (!(await this.cloud.lockAccount(id))) throw EntityNotFoundException.cloudAccount(id);
  }

  private async requireUsage(id: number): Promise<void> {
    if (!(await this.cloud.findActiveUsage(id))) throw EntityNotFoundException.cloudUsage(id);
  }

  /** 같은 플랫폼에 같은 계정이 있으면 DB 유니크 인덱스에 걸린다. 409 로 바꾼다 */
  private async asDuplicate<T>({ platform, login }: CloudAccountRequest, action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (isUniqueViolation(error, ACCOUNT_UNIQUE_INDEX))
        throw DuplicateResourceException.cloudAccount(platform, login);
      throw error;
    }
  }
}
