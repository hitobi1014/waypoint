import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TicketModule } from '../ticket/ticket.module.js';
import { FeedbackChannelController } from './feedback-channel.controller.js';
import { FeedbackChannelRepository } from './feedback-channel.repository.js';
import { FeedbackIntakeService } from './feedback-intake.service.js';
import { FeedbackController } from './feedback.controller.js';
import { FeedbackRepository } from './feedback.repository.js';
import { FeedbackService } from './feedback.service.js';
import { PhotoStorage, R2PhotoStorage } from './photo-storage.js';

/** 의견함: 앱이 보낸 의견을 받고(공개), 프로젝트별로 보고 처리한다(로그인) */
@Module({
  imports: [ProjectRepositoryModule, TicketModule],
  controllers: [FeedbackController, FeedbackChannelController],
  providers: [
    FeedbackIntakeService,
    FeedbackService,
    FeedbackRepository,
    FeedbackChannelRepository,
    { provide: PhotoStorage, useClass: R2PhotoStorage },
  ],
})
export class FeedbackModule {}
