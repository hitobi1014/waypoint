import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { CommonModule } from './common/common.module.js';
import { GlobalExceptionFilter } from './common/exception/global-exception.filter.js';
import { ApiResponseInterceptor } from './common/interceptor/api-response.interceptor.js';
import { buildLoggerParams } from './common/logging/logger.config.js';
import { loadConfig } from './config/app-config.js';
import { DatabaseModule } from './db/database.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CloudModule } from './cloud/cloud.module.js';
import { DocumentModule } from './document/document.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { LabelModule } from './label/label.module.js';
import { MilestoneModule } from './milestone/milestone.module.js';
import { PlayerModule } from './player/player.module.js';
import { ProjectModule } from './project/project.module.js';
import { TechStackModule } from './techstack/techstack.module.js';
import { TicketModule } from './ticket/ticket.module.js';
import { HealthModule } from './health/health.module.js';

const config = loadConfig();

@Module({
  imports: [
    CommonModule,
    LoggerModule.forRoot(buildLoggerParams(config)),
    HealthModule,
    DatabaseModule,
    AuthModule.forRoot(config),
    ProjectModule,
    MilestoneModule,
    LabelModule,
    TicketModule,
    DocumentModule,
    TechStackModule,
    PlayerModule,
    FeedbackModule,
    CloudModule,
    // 도메인 모듈은 각 이슈(#36~)에서 여기에 추가한다
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ApiResponseInterceptor },
  ],
})
export class AppModule {}
