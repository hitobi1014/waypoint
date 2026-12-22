import { Injectable } from '@nestjs/common';
import { DuplicateResourceException, EntityNotFoundException } from '../common/exception/business.exception.js';
import { isUniqueViolation } from '../db/pg-errors.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { toLabelResponse, type LabelResponse } from './dto/label.response.js';
import type { LabelRequest } from './dto/label.schema.js';
import { LabelRepository } from './label.repository.js';

@Injectable()
export class LabelService {
  constructor(
    private readonly labels: LabelRepository,
    private readonly transactions: TransactionManager,
  ) {}

  getLabels(): Promise<LabelResponse[]> {
    return this.transactions.run(async () => (await this.labels.findAllOrderByName()).map(toLabelResponse), {
      readOnly: true,
    });
  }

  async createLabel(request: LabelRequest): Promise<LabelResponse> {
    try {
      return await this.transactions.run(async () => {
        if (await this.labels.existsByName(request.name)) throw DuplicateResourceException.labelName(request.name);
        return toLabelResponse(await this.labels.insert(request));
      });
    } catch (error) {
      throw this.asDuplicate(error, request.name);
    }
  }

  async updateLabel(id: number, request: LabelRequest): Promise<LabelResponse> {
    try {
      return await this.transactions.run(async () => {
        if (!(await this.labels.findById(id))) throw EntityNotFoundException.label(id);
        // 자기 자신은 제외하고 이름 중복 확인
        if (await this.labels.existsByName(request.name, id)) throw DuplicateResourceException.labelName(request.name);
        return toLabelResponse((await this.labels.update(id, request))!);
      });
    } catch (error) {
      throw this.asDuplicate(error, request.name);
    }
  }

  deleteLabel(id: number): Promise<void> {
    return this.transactions.run(async () => {
      if (!(await this.labels.delete(id))) throw EntityNotFoundException.label(id);
    });
  }

  /** 확인과 저장 사이에 같은 이름이 들어와 DB 유니크 제약에 걸려도 500 이 아니라 409 로 응답한다 */
  private asDuplicate(error: unknown, name: string): unknown {
    return isUniqueViolation(error) ? DuplicateResourceException.labelName(name) : error;
  }
}
