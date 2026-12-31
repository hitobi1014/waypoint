import { Injectable } from '@nestjs/common';
import { EntityNotFoundException, InvalidInputException } from '../common/exception/business.exception.js';
import type { LabelRow, MilestoneRow, ProjectRow, TicketRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { sortLabelsByName, toLabelResponse, type LabelResponse } from '../label/dto/label.response.js';
import { LabelRepository } from '../label/label.repository.js';
import { TicketLabelRepository } from '../label/ticket-label.repository.js';
import { assertWithinMilestonePeriod } from '../milestone/milestone-rules.js';
import { MilestoneRepository } from '../milestone/milestone.repository.js';
import { ExpService } from '../player/exp.service.js';
import { ProjectRepository } from '../project/project.repository.js';
import {
  ticketKey,
  toSubtaskSummary,
  toTicketResponse,
  type TicketListResponse,
  type TicketResponse,
} from './dto/ticket.response.js';
import type {
  CreateTicketRequest,
  UpdateDueDateRequest,
  UpdateTicketRequest,
  UpdateTicketStatusRequest,
} from './dto/ticket.schema.js';
import {
  assertMilestoneInProject,
  assertSubtaskDueDate,
  assertValidParent,
  diffTicket,
  isEmptyChanges,
} from './ticket-rules.js';
import { TicketRepository } from './ticket.repository.js';

export interface TicketQuery {
  projectId?: number;
  dueDateFrom?: string;
  dueDateTo?: string;
  includeSubtasks: boolean;
}

@Injectable()
export class TicketService {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly projects: ProjectRepository,
    private readonly milestones: MilestoneRepository,
    private readonly labels: LabelRepository,
    private readonly ticketLabels: TicketLabelRepository,
    private readonly exp: ExpService,
    private readonly transactions: TransactionManager,
  ) {}

  /** @param userId 로그인한 사용자. DONE 으로 만들 때 EXP 이력의 주인이다 */
  createTicket(request: CreateTicketRequest, userId: number): Promise<TicketResponse> {
    return this.transactions.run(async () => {
      const project = await this.requireProject(request.projectId);

      // 서브태스크로 생성하는 경우 부모 검증
      const parent =
        request.parentTicketId === null
          ? undefined
          : await this.requireParent(request.parentTicketId, request.projectId);
      if (parent) assertSubtaskDueDate(parent.dueDate, request.dueDate);

      // 마일스톤은 서브태스크도 요청 값을 그대로 쓴다. null 이면 마일스톤 없이 저장한다
      if (request.milestoneId !== null) {
        await this.validateMilestone(request.milestoneId, request.projectId, request.dueDate);
      }

      // 같은 라벨 ID 가 중복으로 오면 ticket_labels 복합 PK 가 충돌하므로 제거한다. 저장 전에 모두 존재하는지 확인한다
      const labelIds = [...new Set(request.labelIds ?? [])];
      const labels = await this.labels.findByIds(labelIds);
      this.assertLabelsExist(labelIds, labels);

      // 일반 티켓은 같은 프로젝트, 상태(칸반 컬럼)의 맨 끝, 서브태스크는 같은 부모의 서브태스크 맨 끝
      const position = parent
        ? (await this.tickets.findMaxSubtaskPosition(parent.id)) + 1
        : (await this.tickets.findMaxPosition(request.projectId, request.status)) + 1;

      const saved = await this.tickets.insert({
        projectId: request.projectId,
        milestoneId: request.milestoneId,
        parentTicketId: request.parentTicketId,
        title: request.title,
        description: request.description,
        status: request.status,
        priority: request.priority,
        dueDate: request.dueDate,
        estimatedHours: request.estimatedHours,
        externalRef: request.externalRef,
        position,
      });
      await this.ticketLabels.insertAll(saved.id, labelIds);

      // DONE 으로 만들면 바로 지급한다
      if (saved.status === 'DONE') await this.exp.syncTicket(saved, userId);

      // 새로 만든 티켓은 서브태스크를 가질 수 없으므로 subtasks 는 조회 없이 빈 목록
      return toTicketResponse(saved, project.key, this.toLabelResponses(labels), parent?.title ?? null);
    });
  }

  /**
   * 티켓 목록. 티켓 수와 상관없이 쿼리는 고정이다 (티켓, 라벨 연결, 라벨, 프로젝트, 마일스톤, 서브태스크 수, 부모). N+1 이 없다.
   */
  getTickets(query: TicketQuery): Promise<TicketListResponse[]> {
    return this.transactions.run(
      async () => {
        // 기간은 쌍으로만 허용한다 (한쪽만 있으면 조회 범위가 열려 의미가 모호하다)
        if ((query.dueDateFrom === undefined) !== (query.dueDateTo === undefined)) {
          throw new InvalidInputException('dueDateFrom과 dueDateTo는 함께 지정해야 합니다');
        }
        if (query.dueDateFrom !== undefined && query.dueDateTo !== undefined && query.dueDateFrom > query.dueDateTo) {
          throw new InvalidInputException('시작일은 종료일보다 이후일 수 없습니다');
        }
        // 프로젝트 지정 시 존재 검증 (미지정이면 쿼리가 삭제되지 않은 프로젝트의 티켓으로 한정한다)
        if (query.projectId !== undefined) await this.requireProject(query.projectId);

        const tickets = await this.tickets.findAllForList(query);
        if (tickets.length === 0) return [];

        const ticketIds = tickets.map((ticket) => ticket.id);
        const labelIdsByTicket = await this.ticketLabels.findLabelIdsByTicketIds(ticketIds);
        const labelById = new Map(
          (await this.labels.findByIds([...new Set([...labelIdsByTicket.values()].flat())])).map((label) => [
            label.id,
            label,
          ]),
        );
        const projectById = new Map(
          (await this.projects.findActiveByIds([...new Set(tickets.map((ticket) => ticket.projectId))])).map(
            (project) => [project.id, project],
          ),
        );
        // 삭제된 마일스톤은 조회되지 않아 제목이 null 이 된다
        const milestoneTitles = new Map(
          (
            await this.milestones.findActiveByIds([
              ...new Set(tickets.flatMap((ticket) => (ticket.milestoneId === null ? [] : [ticket.milestoneId]))),
            ])
          ).map((milestone) => [milestone.id, milestone.title]),
        );
        const subtaskCounts = await this.tickets.countSubtasksByParentIds(ticketIds);

        // 서브태스크의 부모: 결과에 이미 있으면 재사용하고, 없는 부모만 한 번에 조회한다 (기간 등 조회 조건과 무관하게 가져온다)
        const byId = new Map(tickets.map((ticket) => [ticket.id, ticket]));
        const missingParentIds = [
          ...new Set(
            tickets.flatMap((ticket) =>
              ticket.parentTicketId !== null && !byId.has(ticket.parentTicketId) ? [ticket.parentTicketId] : [],
            ),
          ),
        ];
        for (const parent of await this.tickets.findByIds(missingParentIds)) byId.set(parent.id, parent);

        return tickets.map((ticket): TicketListResponse => {
          const labels = (labelIdsByTicket.get(ticket.id) ?? []).flatMap((id) => labelById.get(id) ?? []);
          const parent = ticket.parentTicketId === null ? undefined : byId.get(ticket.parentTicketId);
          const project = projectById.get(ticket.projectId);
          if (project === undefined) throw EntityNotFoundException.project(ticket.projectId);
          return {
            id: ticket.id,
            key: ticketKey(project.key, ticket),
            projectId: ticket.projectId,
            projectName: project.name,
            milestoneId: ticket.milestoneId,
            title: ticket.title,
            status: ticket.status,
            priority: ticket.priority,
            dueDate: ticket.dueDate,
            position: ticket.position,
            estimatedHours: ticket.estimatedHours,
            updatedAt: ticket.updatedAt,
            labels: this.toLabelResponses(labels),
            milestoneTitle: ticket.milestoneId === null ? null : (milestoneTitles.get(ticket.milestoneId) ?? null),
            subtaskCount: subtaskCounts.get(ticket.id)?.total ?? 0,
            doneSubtaskCount: subtaskCounts.get(ticket.id)?.done ?? 0,
            parentTicketId: ticket.parentTicketId,
            parentTicketTitle: parent?.title ?? null,
            parentTicketDueDate: parent?.dueDate ?? null,
          };
        });
      },
      { readOnly: true },
    );
  }

  /** 티켓 ID 별 번호(`WAY-12`). 없는 티켓과 삭제된 프로젝트의 티켓은 결과에 없다 */
  getTicketKeys(ids: readonly number[]): Promise<Map<number, string>> {
    return this.transactions.run(
      async () => {
        const tickets = await this.tickets.findByIds(ids);
        const projects = await this.projects.findActiveByIds([...new Set(tickets.map((ticket) => ticket.projectId))]);
        const keyByProject = new Map(projects.map((project) => [project.id, project.key]));
        return new Map(
          tickets.flatMap((ticket) => {
            const projectKey = keyByProject.get(ticket.projectId);
            return projectKey === undefined ? [] : [[ticket.id, ticketKey(projectKey, ticket)] as const];
          }),
        );
      },
      { readOnly: true },
    );
  }

  getTicket(ticketId: number): Promise<TicketResponse> {
    return this.transactions.run(
      async () => {
        const ticket = await this.requireTicket(ticketId);
        const project = await this.requireProject(ticket.projectId);
        const labelIds = await this.ticketLabels.findLabelIdsByTicketId(ticketId);
        const labels = await this.labels.findByIds(labelIds);
        return this.toDetailResponse(ticket, project.key, this.toLabelResponses(labels));
      },
      { readOnly: true },
    );
  }

  /**
   * 폼 전체 교체. 바뀐 컬럼만 UPDATE 한다.
   * @param userId 로그인한 사용자. 상태 변경에 따른 EXP 이력의 주인이다
   */
  updateTicket(ticketId: number, request: UpdateTicketRequest, userId: number): Promise<TicketResponse> {
    return this.transactions.run(async () => {
      // 상태가 바뀔 수 있으므로 잠그고 읽는다
      const ticket = await this.tickets.findByIdForUpdate(ticketId);
      if (!ticket) throw EntityNotFoundException.ticket(ticketId);
      // 티켓의 프로젝트 이동은 지원하지 않으므로 검증 기준은 요청이 아니라 티켓이 속한 projectId 다
      const project = await this.requireProject(ticket.projectId);

      if (ticket.parentTicketId !== null) {
        const parent = await this.requireTicket(ticket.parentTicketId);
        assertSubtaskDueDate(parent.dueDate, request.dueDate);
      }
      if (request.milestoneId !== null) {
        await this.validateMilestone(request.milestoneId, ticket.projectId, request.dueDate);
      }

      // 라벨은 검증 후 기존 라벨과의 차이만 반영한다 (DB 변경 전에 검증한다)
      // 추가 = 요청 - 기존, 삭제 = 기존 - 요청. 요청이 비어 있으면 기존 전체가 삭제 대상이라 별도 분기가 없다
      const requestLabelIds = [...new Set(request.labelIds ?? [])];
      const labels = await this.labels.findByIds(requestLabelIds);
      this.assertLabelsExist(requestLabelIds, labels);

      const savedLabelIds = await this.ticketLabels.findLabelIdsByTicketId(ticketId);
      const labelIdsToDelete = savedLabelIds.filter((id) => !requestLabelIds.includes(id));
      const labelIdsToAdd = requestLabelIds.filter((id) => !savedLabelIds.includes(id));
      await this.ticketLabels.deleteAll(ticketId, labelIdsToDelete);
      await this.ticketLabels.insertAll(ticketId, labelIdsToAdd);

      // 상태가 바뀌면 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 놓는다 (서브태스크는 칸반 컬럼이 없어 위치 유지)
      const nextPosition =
        request.status !== ticket.status && ticket.parentTicketId === null
          ? (await this.tickets.findMaxPosition(ticket.projectId, request.status)) + 1
          : null;
      const changes = diffTicket(ticket, request, nextPosition);
      if (!isEmptyChanges(changes)) {
        await this.tickets.update(ticketId, changes);
      } else if (labelIdsToDelete.length > 0 || labelIdsToAdd.length > 0) {
        // 라벨만 바뀌면 티켓 컬럼은 그대로라 수정 시각이 갱신되지 않으므로 명시적으로 갱신한다
        await this.tickets.touch(ticketId);
      }
      await this.clampSubtaskDueDates(ticketId, ticket.parentTicketId, request.dueDate);

      const updated = (await this.tickets.findById(ticketId))!;
      // 지급액과 제목은 이번 요청의 값으로 정해야 하므로 모든 필드를 바꾼 뒤에 호출한다
      if (request.status !== ticket.status) await this.exp.syncTicket(updated, userId);
      return this.toDetailResponse(updated, project.key, this.toLabelResponses(labels));
    });
  }

  /** 응답 본문이 없다 (화면이 낙관적 업데이트를 하므로 변환해서 돌려주지 않는다) */
  updateTicketStatus(ticketId: number, request: UpdateTicketStatusRequest, userId: number): Promise<void> {
    return this.transactions.run(async () => {
      const ticket = await this.tickets.findByIdForUpdate(ticketId);
      if (!ticket) throw EntityNotFoundException.ticket(ticketId);
      await this.requireProject(ticket.projectId);

      if (request.status === ticket.status) return;
      // 다른 칸반 컬럼으로 이동하므로 새 컬럼의 맨 끝에 놓는다. 서브태스크는 위치를 유지한다
      if (ticket.parentTicketId === null) {
        const position = (await this.tickets.findMaxPosition(ticket.projectId, request.status)) + 1;
        await this.tickets.update(ticketId, { status: request.status, position });
      } else {
        await this.tickets.update(ticketId, { status: request.status });
      }
      await this.exp.syncTicket({ ...ticket, status: request.status }, userId);
    });
  }

  updateTicketDueDate(ticketId: number, request: UpdateDueDateRequest): Promise<void> {
    return this.transactions.run(async () => {
      const ticket = await this.requireTicket(ticketId);
      await this.requireProject(ticket.projectId);

      if (ticket.parentTicketId !== null) {
        const parent = await this.requireTicket(ticket.parentTicketId);
        assertSubtaskDueDate(parent.dueDate, request.dueDate);
      }

      // 삭제된 마일스톤은 티켓에 milestoneId 가 남아 있어도 조회되지 않으므로, 404 대신 검증을 건너뛴다
      if (ticket.milestoneId !== null) {
        const milestone = await this.milestones.findActiveById(ticket.milestoneId);
        if (milestone) {
          assertMilestoneInProject(milestone.projectId, ticket.projectId);
          if (request.dueDate !== null) assertWithinMilestonePeriod(milestone, request.dueDate);
        }
      }

      // 마감일 컬럼만 바꾼다 (다른 요청이 바꾼 상태 등을 덮어쓰지 않는다)
      if (request.dueDate !== ticket.dueDate) await this.tickets.update(ticketId, { dueDate: request.dueDate });
      await this.clampSubtaskDueDates(ticketId, ticket.parentTicketId, request.dueDate);
    });
  }

  /** hard delete. 서브태스크와 라벨 연결은 FK CASCADE 로 함께 지워진다 */
  deleteTicket(ticketId: number): Promise<void> {
    return this.transactions.run(async () => {
      const ticket = await this.requireTicket(ticketId);
      await this.requireProject(ticket.projectId);
      await this.tickets.delete(ticketId);
    });
  }

  /**
   * 상세/수정 응답. 서브태스크 관련 필드(부모 제목, 자식 목록)를 여기서 한 번에 채운다.
   * 서브태스크는 부모 제목을 조회하고 subtasks 는 빈 배열, 일반 티켓은 자식 목록을 위치순으로 조회한다.
   */
  private async toDetailResponse(
    ticket: TicketRow,
    projectKey: string,
    labels: LabelResponse[],
  ): Promise<TicketResponse> {
    if (ticket.parentTicketId !== null) {
      const parent = await this.tickets.findById(ticket.parentTicketId);
      return toTicketResponse(ticket, projectKey, labels, parent?.title ?? null);
    }
    const subtasks = (await this.tickets.findSubtasks(ticket.id)).map((subtask) =>
      toSubtaskSummary(subtask, projectKey),
    );
    return toTicketResponse(ticket, projectKey, labels, null, subtasks);
  }

  /** 일반 티켓의 마감일보다 늦은 서브태스크를 같은 마감일로 당긴다. 서브태스크는 자식이 없고, 마감일이 없으면 기준이 없다 */
  private async clampSubtaskDueDates(ticketId: number, parentTicketId: number | null, dueDate: string | null) {
    if (dueDate === null || parentTicketId !== null) return;
    await this.tickets.clampSubtaskDueDates(ticketId, dueDate);
  }

  private async requireTicket(id: number): Promise<TicketRow> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw EntityNotFoundException.ticket(id);
    return ticket;
  }

  private async requireProject(id: number): Promise<ProjectRow> {
    const project = await this.projects.findActiveById(id);
    if (!project) throw EntityNotFoundException.project(id);
    return project;
  }

  private async requireParent(parentTicketId: number, projectId: number): Promise<TicketRow> {
    const parent = await this.requireTicket(parentTicketId);
    assertValidParent(parent, projectId);
    return parent;
  }

  private async validateMilestone(milestoneId: number, projectId: number, dueDate: string | null): Promise<void> {
    const milestone: MilestoneRow | undefined = await this.milestones.findActiveById(milestoneId);
    if (!milestone) throw EntityNotFoundException.milestone(milestoneId);
    assertMilestoneInProject(milestone.projectId, projectId);
    if (dueDate !== null) assertWithinMilestonePeriod(milestone, dueDate);
  }

  /** 요청한 라벨 ID 중 없는 것이 있으면 저장 전에 404 LABEL_NOT_FOUND */
  private assertLabelsExist(ids: readonly number[], labels: readonly LabelRow[]): void {
    const found = new Set(labels.map((label) => label.id));
    const missing = ids.find((id) => !found.has(id));
    if (missing !== undefined) throw EntityNotFoundException.label(missing);
  }

  private toLabelResponses(labels: readonly LabelRow[]): LabelResponse[] {
    return sortLabelsByName(labels).map(toLabelResponse);
  }
}
