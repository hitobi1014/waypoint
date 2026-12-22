import { Injectable } from '@nestjs/common';
import { DuplicateResourceException, EntityNotFoundException } from '../common/exception/business.exception.js';
import { isUniqueViolation } from '../db/pg-errors.js';
import type { ProjectTechStackRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { ProjectRepository } from '../project/project.repository.js';
import {
  toTechStackResponse,
  type TechStackResponse,
  type TechStackSuggestionResponse,
} from './dto/techstack.response.js';
import type { CreateTechStackRequest, UpdateTechStackRequest } from './dto/techstack.schema.js';
import { TechStackRepository } from './techstack.repository.js';

const NAME_UNIQUE_INDEX = 'uk_project_tech_stacks_project_name';
const SUGGESTION_LIMIT = 10;

@Injectable()
export class TechStackService {
  constructor(
    private readonly techStacks: TechStackRepository,
    private readonly projects: ProjectRepository,
    private readonly transactions: TransactionManager,
  ) {}

  /** 분류 선언 순서 > 등록 순 */
  getTechStacks(projectId: number): Promise<TechStackResponse[]> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        return (await this.techStacks.findByProjectId(projectId)).map(toTechStackResponse);
      },
      { readOnly: true },
    );
  }

  async createTechStack(request: CreateTechStackRequest): Promise<TechStackResponse> {
    return this.asDuplicate(request.name, () =>
      this.transactions.run(async () => {
        await this.requireProject(request.projectId);
        await this.assertNameAvailable(request.projectId, request.name);
        const { projectId, ...values } = request;
        return toTechStackResponse(await this.techStacks.insert(projectId, values));
      }),
    );
  }

  async updateTechStack(id: number, request: UpdateTechStackRequest): Promise<TechStackResponse> {
    return this.asDuplicate(request.name, () =>
      this.transactions.run(async () => {
        const techStack = await this.requireTechStack(id);
        await this.assertNameAvailable(techStack.projectId, request.name, id);
        return toTechStackResponse((await this.techStacks.update(id, request))!);
      }),
    );
  }

  /** hard delete */
  deleteTechStack(id: number): Promise<void> {
    return this.transactions.run(async () => {
      await this.requireTechStack(id);
      await this.techStacks.delete(id);
    });
  }

  /**
   * 다른 프로젝트에서 쓴 이름 추천. 대소문자만 다른 이름은 하나로 묶고, 가장 최근에 등록한 항목의 표기와 분류를 쓴다.
   * 검색어가 비어 있으면 빈 배열이다.
   */
  getSuggestions(projectId: number, query: string): Promise<TechStackSuggestionResponse[]> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        const keyword = query.trim();
        if (keyword === '') return [];
        return this.techStacks.findSuggestions(projectId, escapeLike(keyword), SUGGESTION_LIMIT);
      },
      { readOnly: true },
    );
  }

  /**
   * 사전 검사를 함께 통과한 동시 요청은 DB 유니크 인덱스에 걸린다. 그대로 두면 500 이므로 409 로 바꾼다.
   * 다른 제약의 위반은 그대로 던진다.
   */
  private async asDuplicate<T>(name: string, action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (isUniqueViolation(error, NAME_UNIQUE_INDEX)) throw DuplicateResourceException.techStackName(name);
      throw error;
    }
  }

  /** 항목이 있고 프로젝트도 살아 있어야 한다 */
  private async requireTechStack(id: number): Promise<ProjectTechStackRow> {
    const techStack = await this.techStacks.findById(id);
    if (!techStack) throw EntityNotFoundException.techStack(id);
    await this.requireProject(techStack.projectId);
    return techStack;
  }

  private async requireProject(projectId: number): Promise<void> {
    if (!(await this.projects.findActiveById(projectId))) throw EntityNotFoundException.project(projectId);
  }

  private async assertNameAvailable(projectId: number, name: string, exceptId?: number): Promise<void> {
    if (await this.techStacks.existsName(projectId, name, exceptId))
      throw DuplicateResourceException.techStackName(name);
  }
}

/** `%`, `_` 를 와일드카드가 아닌 글자로 검색한다. 이스케이프 문자('!') 자신을 먼저 바꾼다 */
export const escapeLike = (keyword: string): string =>
  keyword.replaceAll('!', '!!').replaceAll('%', '!%').replaceAll('_', '!_');
