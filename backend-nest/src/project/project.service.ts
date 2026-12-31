import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { todayInServiceZone } from '../common/constant/time-zones.js';
import { DuplicateResourceException, EntityNotFoundException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { TICKET_STATUSES, type ProjectRow, type TicketStatus } from '../db/schema/index.js';
import { isUniqueViolation } from '../db/pg-errors.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { DocumentRepository } from '../document/document.repository.js';
import { MilestoneRepository } from '../milestone/milestone.repository.js';
import { TicketStatsRepository } from '../ticket/ticket-stats.repository.js';
import type { CreateProjectRequest, UpdateProjectRequest } from './dto/project.schema.js';
import {
  toProjectResponse,
  type ProjectDetailResponse,
  type ProjectListResponse,
  type ProjectResponse,
} from './dto/project.response.js';
import { daysUntilDue, isOverdue, progressPercent, sortMilestonesForDetail } from './project-detail.js';
import { assertDateRange } from './project-rules.js';
import { ProjectRepository } from './project.repository.js';

const RECENT_TICKET_LIMIT = 5;

/** 프로젝트가 없거나 삭제되었을 때 (이 API 들은 기존 서버처럼 일반 코드 ENTITY_NOT_FOUND 를 쓴다) */
const projectNotFound = (id: number) =>
  new EntityNotFoundException(ErrorCode.ENTITY_NOT_FOUND, `프로젝트를 찾을 수 없습니다. id=${id}`);

@Injectable()
export class ProjectService {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly milestones: MilestoneRepository,
    private readonly tickets: TicketStatsRepository,
    private readonly documents: DocumentRepository,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  async createProject(request: CreateProjectRequest): Promise<ProjectResponse> {
    try {
      return await this.transactions.run(async () => toProjectResponse(await this.projects.insert(request)));
    } catch (error) {
      if (isUniqueViolation(error, 'uk_projects_key')) throw DuplicateResourceException.projectKey(request.key);
      throw error;
    }
  }

  /**
   * 프로젝트 목록 (생성일 최신순).
   * 프로젝트 수와 상관없이 쿼리는 4개다 (프로젝트, 마일스톤 수, 티켓 수, 진행률). N+1 이 없다.
   */
  getAllProjects(): Promise<ProjectListResponse[]> {
    return this.transactions.run(
      async () => {
        const projects = await this.projects.findAllActive();
        if (projects.length === 0) return [];

        const ids = projects.map((project) => project.id);
        const milestoneCounts = await this.milestones.countByProjectIds(ids);
        const ticketCounts = await this.tickets.countByProjectIds(ids);
        const progresses = await this.tickets.progressByProjectIds(ids);

        return projects.map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name,
          status: project.status,
          updatedAt: project.updatedAt,
          progress: progresses.get(project.id) ?? 0,
          milestoneCount: milestoneCounts.get(project.id) ?? 0,
          ticketCount: ticketCounts.get(project.id) ?? 0,
        }));
      },
      { readOnly: true },
    );
  }

  /** 프로젝트 상세. 쿼리 수는 고정이고(7개) 마일스톤별 티켓 수는 한 번에 집계한다 */
  getProjectById(id: number): Promise<ProjectDetailResponse> {
    return this.transactions.run(
      async () => {
        const project = await this.requireProject(id);
        const milestones = await this.milestones.findActiveByProjectId(id);

        // 티켓이 있는 상태만 집계에 있으므로, 모든 상태를 0으로 채워 응답에 항상 5개 키가 있게 한다
        const countByStatus = await this.tickets.countByStatus(id);
        const statusCounts = Object.fromEntries(
          TICKET_STATUSES.map((status) => [status, countByStatus.get(status) ?? 0]),
        ) as Record<TicketStatus, number>;
        const totalTickets = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
        const doneTickets = statusCounts.DONE;

        const milestoneTicketCounts = await this.tickets.countByMilestone(id);
        const recentTickets = await this.tickets.findRecentOpen(id, RECENT_TICKET_LIMIT);
        const totalNonDoneTickets = await this.tickets.countOpen(id);
        const totalDocuments = await this.documents.countActiveByProjectId(id);

        // 기준일: 서울 시간대의 오늘
        const today = todayInServiceZone(this.clock);

        return {
          ...toProjectResponse(project),
          statistics: {
            progress: progressPercent(doneTickets, totalTickets),
            totalTickets,
            doneTickets,
            totalMilestones: milestones.length,
            totalDocuments,
            daysUntilDue: daysUntilDue(today, project.dueDate),
          },
          milestones: sortMilestonesForDetail(
            milestones.map((milestone) => ({
              id: milestone.id,
              title: milestone.title,
              status: milestone.status,
              startDate: milestone.startDate,
              dueDate: milestone.dueDate,
              isOverdue: isOverdue(milestone.status, milestone.dueDate, today),
              totalTickets: milestoneTicketCounts.get(milestone.id)?.total ?? 0,
              doneTickets: milestoneTicketCounts.get(milestone.id)?.done ?? 0,
            })),
          ),
          ticketSummary: { statusCounts, totalNonDoneTickets },
          recentTickets,
        };
      },
      { readOnly: true },
    );
  }

  /** 폼 전체 교체. 받은 값으로 키를 뺀 모든 필드를 바꾼다 (생략한 선택 필드는 null) */
  updateProject(id: number, request: UpdateProjectRequest): Promise<ProjectResponse> {
    return this.transactions.run(async () => {
      assertDateRange(request);
      const updated = await this.projects.update(id, request);
      if (!updated) throw projectNotFound(id);
      return toProjectResponse(updated);
    });
  }

  /** soft delete. 마일스톤, 티켓, 문서는 그대로 두고 프로젝트만 숨긴다 */
  deleteProject(id: number): Promise<void> {
    return this.transactions.run(async () => {
      if (!(await this.projects.softDelete(id))) throw projectNotFound(id);
    });
  }

  private async requireProject(id: number): Promise<ProjectRow> {
    const project = await this.projects.findActiveById(id);
    if (!project) throw projectNotFound(id);
    return project;
  }
}
