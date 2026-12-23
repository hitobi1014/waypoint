import { Injectable } from '@nestjs/common';
import { EntityNotFoundException, InvalidInputException } from '../common/exception/business.exception.js';
import type { MilestoneRow, ProjectRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { DocumentRepository } from '../document/document.repository.js';
import { assertWithinProjectPeriod } from '../project/project-rules.js';
import { ExpService } from '../player/exp.service.js';
import { ProjectRepository } from '../project/project.repository.js';
import { TicketStatsRepository } from '../ticket/ticket-stats.repository.js';
import { toMilestoneResponse, type MilestoneResponse } from './dto/milestone.response.js';
import type { CreateMilestoneRequest, UpdateMilestoneRequest } from './dto/milestone.schema.js';
import { MilestoneRepository } from './milestone.repository.js';

const NO_TICKETS = { total: 0, done: 0 };

@Injectable()
export class MilestoneService {
  constructor(
    private readonly milestones: MilestoneRepository,
    private readonly projects: ProjectRepository,
    private readonly tickets: TicketStatsRepository,
    private readonly documents: DocumentRepository,
    private readonly exp: ExpService,
    private readonly transactions: TransactionManager,
  ) {}

  /**
   * 프로젝트의 마일스톤 목록. 마일스톤 수와 상관없이 쿼리는 3개다 (프로젝트 확인, 마일스톤, 티켓 집계). N+1 이 없다.
   * 프로젝트가 없거나 삭제되었으면 404 이고, 삭제된 프로젝트의 마일스톤은 보이지 않는다.
   */
  getMilestones(projectId: number): Promise<MilestoneResponse[]> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        const milestones = await this.milestones.findActiveByProjectId(projectId);
        if (milestones.length === 0) return [];

        // 티켓이 없는 마일스톤은 집계 결과에 없으므로 0으로 채운다
        const counts = await this.tickets.countByMilestone(projectId);
        return milestones.map((milestone) => toMilestoneResponse(milestone, counts.get(milestone.id) ?? NO_TICKETS));
      },
      { readOnly: true },
    );
  }

  createMilestone(request: CreateMilestoneRequest): Promise<MilestoneResponse> {
    return this.transactions.run(async () => {
      const project = await this.requireProject(request.projectId);
      assertWithinProjectPeriod(project, request.startDate, request.dueDate);

      const saved = await this.milestones.insert({ ...request, status: 'PLANNED' });
      // 방금 만든 마일스톤에는 티켓이 있을 수 없으므로 집계 없이 0으로 응답한다
      return toMilestoneResponse(saved, NO_TICKETS);
    });
  }

  /**
   * 폼 전체 교체.
   * @param userId 로그인한 사용자. 상태 변경에 따른 EXP 이력의 주인이다
   */
  updateMilestone(id: number, request: UpdateMilestoneRequest, userId: number): Promise<MilestoneResponse> {
    return this.transactions.run(async () => {
      // 상태가 바뀔 수 있으므로 잠그고 읽는다
      const milestone = await this.milestones.findActiveByIdForUpdate(id);
      if (!milestone) throw EntityNotFoundException.milestone(id);

      const project = await this.requireProject(milestone.projectId);
      assertWithinProjectPeriod(project, request.startDate, request.dueDate);
      if (request.startDate !== null && request.dueDate !== null && request.startDate > request.dueDate) {
        throw new InvalidInputException('시작일은 종료일보다 이전이거나 같아야 합니다');
      }

      const updated = (await this.milestones.update(id, request)) as MilestoneRow;
      // 이력의 제목은 위에서 바꾼 새 제목이어야 하므로 수정한 뒤에 호출한다
      if (request.status !== milestone.status) await this.exp.syncMilestone(updated, userId);
      // 티켓 수는 수정 대상이 아니지만 응답에는 현재 값이 필요하다
      const counts = await this.tickets.countByMilestone(updated.projectId);
      return toMilestoneResponse(updated, counts.get(id) ?? NO_TICKETS);
    });
  }

  /** soft delete. 문서의 마일스톤 연결도 같은 트랜잭션에서 끊는다 */
  deleteMilestone(id: number): Promise<void> {
    return this.transactions.run(async () => {
      const milestone = await this.milestones.findActiveById(id);
      if (!milestone) throw EntityNotFoundException.milestone(id);
      await this.requireProject(milestone.projectId);

      await this.milestones.softDelete(id);
      await this.documents.detachMilestone(id);
    });
  }

  /** 프로젝트가 없거나 삭제되었으면 404 PROJECT_NOT_FOUND */
  private async requireProject(projectId: number): Promise<ProjectRow> {
    const project = await this.projects.findActiveById(projectId);
    if (!project) throw EntityNotFoundException.project(projectId);
    return project;
  }
}
