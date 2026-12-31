import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ValidationMessages } from '../common/constant/validation-limits.js';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import type { FeedbackChannelResponse } from './dto/feedback.response.js';
import { updateFeedbackChannelSchema, type UpdateFeedbackChannelRequest } from './dto/feedback.schema.js';
import { FeedbackService } from './feedback.service.js';

const projectIdParam = () => new IntParamPipe(ValidationMessages.PROJECT_ID_POSITIVE);

@ApiTags('feedback')
@Controller('api/projects/:projectId/feedback-channel')
export class FeedbackChannelController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get()
  get(@Param('projectId', projectIdParam()) projectId: number): Promise<FeedbackChannelResponse> {
    return this.feedback.getChannel(projectId);
  }

  @Put()
  update(
    @Param('projectId', projectIdParam()) projectId: number,
    @Body({ schema: updateFeedbackChannelSchema }) request: UpdateFeedbackChannelRequest,
  ): Promise<FeedbackChannelResponse> {
    return this.feedback.setChannelEnabled(projectId, request.enabled);
  }

  @Post('key')
  @HttpCode(200)
  reissueKey(@Param('projectId', projectIdParam()) projectId: number): Promise<FeedbackChannelResponse> {
    return this.feedback.reissueKey(projectId);
  }
}
