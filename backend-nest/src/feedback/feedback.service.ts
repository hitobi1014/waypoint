import { Injectable, Logger } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { BusinessException, EntityNotFoundException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import type { FeedbackRow, FeedbackStatus } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { ProjectRepository } from '../project/project.repository.js';
import { TicketService } from '../ticket/ticket.service.js';
import {
  toChannelResponse,
  toFeedbackResponse,
  type FeedbackChannelResponse,
  type FeedbackCountsResponse,
  type FeedbackPageResponse,
  type FeedbackResponse,
  type NewFeedbackCountResponse,
} from './dto/feedback.response.js';
import type { CreateFeedbackTicketRequest } from './dto/feedback.schema.js';
import { FeedbackChannelRepository } from './feedback-channel.repository.js';
import { ticketDescription } from './feedback-ticket.js';
import { FeedbackRepository } from './feedback.repository.js';
import { PhotoStorage } from './photo-storage.js';

/** 로그인한 사용자가 보는 의견함 */
@Injectable()
export class FeedbackService {
  static readonly PAGE_SIZE = 30;

  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly channels: FeedbackChannelRepository,
    private readonly feedbacks: FeedbackRepository,
    private readonly photos: PhotoStorage,
    private readonly projects: ProjectRepository,
    private readonly tickets: TicketService,
    private readonly transactions: TransactionManager,
  ) {}

  getChannel(projectId: number): Promise<FeedbackChannelResponse> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        return toChannelResponse(await this.channels.findByProjectId(projectId));
      },
      { readOnly: true },
    );
  }

  setChannelEnabled(projectId: number, enabled: boolean): Promise<FeedbackChannelResponse> {
    return this.transactions.run(async () => {
      await this.requireProject(projectId);
      return toChannelResponse(await this.channels.upsertEnabled(projectId, enabled, newAccessKey()));
    });
  }

  /** 새 키를 발급하면 이전 키를 넣은 앱은 더 이상 의견을 보낼 수 없다 */
  reissueKey(projectId: number): Promise<FeedbackChannelResponse> {
    return this.transactions.run(async () => {
      await this.requireProject(projectId);
      const channel = await this.channels.replaceKey(projectId, newAccessKey());
      if (!channel) throw new BusinessException(ErrorCode.FEEDBACK_CHANNEL_NOT_FOUND);
      return toChannelResponse(channel);
    });
  }

  getPage(projectId: number, status?: FeedbackStatus, before?: number): Promise<FeedbackPageResponse> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        const limit = FeedbackService.PAGE_SIZE;
        const rows = await this.feedbacks.findPage({ projectId, status, before, limit: limit + 1 });
        const items = rows.slice(0, limit);
        return {
          items: await this.toResponses(items),
          nextBefore: rows.length > limit ? items[items.length - 1].id : null,
        };
      },
      { readOnly: true },
    );
  }

  /** 알림 표시용. 모든 프로젝트를 한 번에 센다 */
  getNewCounts(): Promise<NewFeedbackCountResponse[]> {
    return this.transactions.run(() => this.feedbacks.countNewByProject(), { readOnly: true });
  }

  getCounts(projectId: number): Promise<FeedbackCountsResponse> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        const counts: FeedbackCountsResponse = { NEW: 0, CHECKED: 0, ON_HOLD: 0 };
        for (const { status, total } of await this.feedbacks.countByStatus(projectId)) counts[status] = total;
        return counts;
      },
      { readOnly: true },
    );
  }

  async getFeedback(id: number): Promise<FeedbackResponse> {
    return this.toResponse(await this.requireFeedback(id));
  }

  async getPhoto(id: number): Promise<Buffer> {
    const { photoKey } = await this.requireFeedback(id);
    const photo =
      photoKey === null || !this.photos.enabled ? undefined : await this.fromStorage(() => this.photos.get(photoKey));
    if (!photo) throw new BusinessException(ErrorCode.FEEDBACK_PHOTO_NOT_FOUND);
    return photo;
  }

  async updateStatus(id: number, status: FeedbackStatus): Promise<FeedbackResponse> {
    await this.requireFeedback(id);
    const updated = await this.feedbacks.update(id, { status });
    if (!updated) throw EntityNotFoundException.feedback(id);
    return this.toResponse(updated);
  }

  /** 의견 하나로 티켓은 하나만 만든다. 만든 티켓을 지우면 연결이 풀려 다시 만들 수 있다 */
  createTicket(id: number, request: CreateFeedbackTicketRequest, userId: number): Promise<FeedbackResponse> {
    return this.transactions.run(async () => {
      const feedback = await this.feedbacks.lockById(id);
      if (!feedback) throw EntityNotFoundException.feedback(id);
      if (feedback.ticketId !== null) throw new BusinessException(ErrorCode.FEEDBACK_TICKET_EXISTS);

      const ticket = await this.tickets.createTicket(
        {
          projectId: feedback.projectId,
          title: request.title,
          description: ticketDescription(feedback),
          status: 'BACKLOG',
          priority: request.priority,
          milestoneId: null,
          dueDate: null,
          estimatedHours: null,
          externalRef: null,
          labelIds: null,
          parentTicketId: null,
        },
        userId,
      );
      const updated = await this.feedbacks.update(id, { ticketId: ticket.id, status: 'CHECKED' });
      return toFeedbackResponse(updated!, ticket.key);
    });
  }

  /** 사진부터 지운다. 사진을 지우지 못하면 의견도 남겨서 다시 시도할 수 있게 한다 */
  async deleteFeedback(id: number): Promise<void> {
    const { photoKey } = await this.requireFeedback(id);
    if (photoKey !== null) await this.fromStorage(() => this.photos.delete(photoKey));
    await this.feedbacks.delete(id);
  }

  private async toResponse(row: FeedbackRow): Promise<FeedbackResponse> {
    const [response] = await this.toResponses([row]);
    return response;
  }

  /** 티켓 번호는 한 번에 조회한다 */
  private async toResponses(rows: FeedbackRow[]): Promise<FeedbackResponse[]> {
    const ticketIds = rows.flatMap((row) => row.ticketId ?? []);
    const keys = ticketIds.length === 0 ? new Map<number, string>() : await this.tickets.getTicketKeys(ticketIds);
    return rows.map((row) => toFeedbackResponse(row, row.ticketId === null ? null : (keys.get(row.ticketId) ?? null)));
  }

  private async fromStorage<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      this.logger.error('사진 저장소 요청 실패', error instanceof Error ? error.stack : String(error));
      throw new BusinessException(ErrorCode.PHOTO_STORAGE_FAILED);
    }
  }

  private async requireFeedback(id: number): Promise<FeedbackRow> {
    const feedback = await this.feedbacks.findById(id);
    if (!feedback) throw EntityNotFoundException.feedback(id);
    return feedback;
  }

  private async requireProject(projectId: number): Promise<void> {
    if (!(await this.projects.findActiveById(projectId))) throw EntityNotFoundException.project(projectId);
  }
}

const newAccessKey = () => `wpf_${randomBytes(24).toString('base64url')}`;
