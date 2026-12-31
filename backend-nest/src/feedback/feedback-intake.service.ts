import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, createHmac } from 'node:crypto';
import { Clock } from '../common/clock/clock.js';
import { BusinessException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { FeedbackRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import type { SubmitFeedbackResponse } from './dto/feedback.response.js';
import type { SubmitFeedbackRequest } from './dto/feedback.schema.js';
import { FeedbackChannelRepository } from './feedback-channel.repository.js';
import { photoKeyOf } from './feedback-photo.js';
import { FeedbackRepository } from './feedback.repository.js';
import { PhotoStorage } from './photo-storage.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** 앱이 로그인 없이 보낸 의견을 받는다. 저장만 하고 아무것도 읽어 주지 않는다 */
@Injectable()
export class FeedbackIntakeService {
  static readonly MAX_PER_SENDER_HOUR = 10;
  static readonly MAX_PER_PROJECT_DAY = 200;
  static readonly RETENTION_MS = 365 * DAY_MS;

  private readonly logger = new Logger(FeedbackIntakeService.name);
  private readonly senderKey: Buffer;

  constructor(
    private readonly channels: FeedbackChannelRepository,
    private readonly feedbacks: FeedbackRepository,
    private readonly photos: PhotoStorage,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    // IPv4 는 경우의 수가 적어 해시만으로는 되돌릴 수 있다. DB 안에는 없는 서버만의 값(접속 문자열)에서 키를 만든다
    this.senderKey = createHash('sha256').update(`feedback-sender:${config.DATABASE_URL}`).digest();
  }

  async submit(request: SubmitFeedbackRequest, ip: string): Promise<SubmitFeedbackResponse> {
    const feedback = await this.save(request, ip);
    // 사진은 트랜잭션 밖에서 올린다 (외부 호출 동안 DB 연결과 잠금을 잡고 있지 않는다)
    const photoSaved = request.photo === null || (await this.savePhoto(feedback, request.photo));
    return { id: feedback.clientId, photoSaved };
  }

  private save(request: SubmitFeedbackRequest, ip: string): Promise<FeedbackRow> {
    return this.transactions.run(async () => {
      const channel = await this.channels.lockOpenByAccessKey(request.accessKey);
      if (!channel) throw new BusinessException(ErrorCode.FEEDBACK_NOT_ACCEPTED);

      // 응답을 받지 못해 다시 보낸 의견. 횟수에 넣지 않고 처음 것을 그대로 쓴다
      const existing = await this.feedbacks.findByClientId(channel.projectId, request.id);
      if (existing) return existing;

      const now = this.clock.now();
      const senderHash = this.senderHash(ip, now);
      await this.assertWithinLimits(channel.projectId, senderHash, now);

      // 예약 작업이 없으므로 새 의견을 받을 때 보관 기간이 지난 것을 지운다 (사진은 R2 수명 규칙이 지운다)
      await this.feedbacks.deleteCreatedBefore(new Date(now.getTime() - FeedbackIntakeService.RETENTION_MS));

      const { accessKey: _accessKey, id, photo: _photo, ...values } = request;
      return this.feedbacks.insert({
        ...values,
        projectId: channel.projectId,
        clientId: id,
        senderHash,
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  private async assertWithinLimits(projectId: number, senderHash: string, now: Date): Promise<void> {
    const since = (ms: number) => new Date(now.getTime() - ms);
    const bySender = await this.feedbacks.countBySenderSince(projectId, senderHash, since(HOUR_MS));
    const byProject = await this.feedbacks.countByProjectSince(projectId, since(DAY_MS));
    if (
      bySender >= FeedbackIntakeService.MAX_PER_SENDER_HOUR ||
      byProject >= FeedbackIntakeService.MAX_PER_PROJECT_DAY
    ) {
      throw new BusinessException(ErrorCode.TOO_MANY_FEEDBACKS);
    }
  }

  /** 사진을 저장하지 못해도 의견은 남긴다 */
  private async savePhoto(feedback: FeedbackRow, jpeg: Buffer): Promise<boolean> {
    if (feedback.photoKey !== null) return true;
    if (!this.photos.enabled) {
      this.logger.warn('R2 설정이 없어 의견 사진을 저장하지 않았습니다');
      return false;
    }
    const photoKey = photoKeyOf(feedback.projectId, feedback.clientId);
    try {
      await this.photos.put(photoKey, jpeg);
    } catch (error) {
      this.logger.error('의견 사진을 저장하지 못했습니다', error instanceof Error ? error.stack : String(error));
      return false;
    }
    await this.feedbacks.update(feedback.id, { photoKey });
    return true;
  }

  /** 날짜를 섞어 같은 사람의 의견이 날을 넘어 이어지지 않게 한다 */
  private senderHash(ip: string, now: Date): string {
    return createHmac('sha256', this.senderKey)
      .update(`${now.toISOString().slice(0, 10)}:${ip}`)
      .digest('hex');
  }
}
