import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Public } from '../auth/decorators.js';
import type { UserPrincipal } from '../auth/user-principal.js';
import { ValidationMessages } from '../common/constant/validation-limits.js';
import { assertFeedbackProxy } from '../common/http/feedback-intake.js';
import { RawResponse } from '../common/interceptor/api-response.interceptor.js';
import { IntParamPipe, OptionalPositiveIntPipe } from '../common/validation/param.pipes.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { FeedbackStatus } from '../db/schema/index.js';
import type {
  FeedbackCountsResponse,
  FeedbackPageResponse,
  FeedbackResponse,
  NewFeedbackCountResponse,
  SubmitFeedbackResponse,
} from './dto/feedback.response.js';
import {
  createFeedbackTicketSchema,
  submitFeedbackSchema,
  updateFeedbackStatusSchema,
  type CreateFeedbackTicketRequest,
  type SubmitFeedbackRequest,
  type UpdateFeedbackStatusRequest,
} from './dto/feedback.schema.js';
import { FeedbackIntakeService } from './feedback-intake.service.js';
import { FeedbackStatusPipe } from './feedback-status.pipe.js';
import { FeedbackService } from './feedback.service.js';

const feedbackId = () => new IntParamPipe(ValidationMessages.FEEDBACK_ID_POSITIVE);
const projectIdQuery = () => new IntParamPipe(ValidationMessages.PROJECT_ID_POSITIVE);

/**
 * 앱은 Vercel(프론트 주소)을 거쳐 들어온다. `req.ip` 는 Vercel 의 주소라 모든 사용자가 같아 보일 수 있으므로
 * Vercel 이 적어 준 사용자 주소를 먼저 쓴다. 직접 호출하면 꾸며 낼 수 있으므로 운영에서는 `FEEDBACK_PROXY_SECRET` 으로 직접 호출을 막는다.
 */
const senderIp = (req: Request): string => req.get('x-vercel-forwarded-for') ?? req.ip ?? 'unknown';

@ApiTags('feedback')
@Controller('api/feedback')
export class FeedbackController {
  private readonly logger = new Logger(FeedbackController.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly intake: FeedbackIntakeService,
    private readonly feedback: FeedbackService,
  ) {}

  /** 앱 사용자는 Waypoint 계정이 없으므로 공개 경로다. 프로젝트의 접수 키가 있어야 하고 저장만 한다 */
  @Public()
  @Post()
  submit(
    @Body({ schema: submitFeedbackSchema }) request: SubmitFeedbackRequest,
    @Req() req: Request,
  ): Promise<SubmitFeedbackResponse> {
    // 미들웨어는 정확한 경로만 본다. `/api/feedback/` 처럼 라우터만 같게 보는 경로로 피하지 못하게 여기서도 확인한다
    assertFeedbackProxy(req, this.config.FEEDBACK_PROXY_SECRET);
    if (this.config.FEEDBACK_PROXY_SECRET && !req.get('x-vercel-forwarded-for')) {
      this.logger.warn('Vercel 이 사용자 주소를 넘기지 않아 여러 사용자가 횟수 제한을 함께 씁니다');
    }
    return this.intake.submit(request, senderIp(req));
  }

  @Get()
  list(
    @Query('projectId', projectIdQuery()) projectId: number,
    @Query('status', new FeedbackStatusPipe()) status: FeedbackStatus | undefined,
    @Query('before', new OptionalPositiveIntPipe()) before: number | undefined,
  ): Promise<FeedbackPageResponse> {
    return this.feedback.getPage(projectId, status, before);
  }

  @Get('counts')
  counts(@Query('projectId', projectIdQuery()) projectId: number): Promise<FeedbackCountsResponse> {
    return this.feedback.getCounts(projectId);
  }

  @Get('new-counts')
  newCounts(): Promise<NewFeedbackCountResponse[]> {
    return this.feedback.getNewCounts();
  }

  @Get(':id')
  get(@Param('id', feedbackId()) id: number): Promise<FeedbackResponse> {
    return this.feedback.getFeedback(id);
  }

  @RawResponse()
  @Get(':id/photo')
  @Header('Cache-Control', 'private, max-age=3600')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(@Param('id', feedbackId()) id: number): Promise<StreamableFile> {
    return new StreamableFile(await this.feedback.getPhoto(id), { type: 'image/jpeg' });
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', feedbackId()) id: number,
    @Body({ schema: updateFeedbackStatusSchema }) request: UpdateFeedbackStatusRequest,
  ): Promise<FeedbackResponse> {
    return this.feedback.updateStatus(id, request.status);
  }

  @Post(':id/ticket')
  createTicket(
    @Param('id', feedbackId()) id: number,
    @Body({ schema: createFeedbackTicketSchema }) request: CreateFeedbackTicketRequest,
    @CurrentUser() user: UserPrincipal,
  ): Promise<FeedbackResponse> {
    return this.feedback.createTicket(id, request, user.userId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', feedbackId()) id: number): Promise<void> {
    return this.feedback.deleteFeedback(id);
  }
}
