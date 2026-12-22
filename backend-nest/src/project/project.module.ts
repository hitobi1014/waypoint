import { Module } from '@nestjs/common';
import { DocumentRepositoryModule } from '../document/document-repository.module.js';
import { MilestoneModule } from '../milestone/milestone.module.js';
import { TicketStatsModule } from '../ticket/ticket-stats.module.js';
import { ProjectRepositoryModule } from './project-repository.module.js';
import { ProjectController } from './project.controller.js';
import { ProjectService } from './project.service.js';

@Module({
  imports: [ProjectRepositoryModule, MilestoneModule, TicketStatsModule, DocumentRepositoryModule],
  controllers: [ProjectController],
  providers: [ProjectService],
})
export class ProjectModule {}
