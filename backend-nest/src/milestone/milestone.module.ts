import { Module } from '@nestjs/common';
import { DocumentModule } from '../document/document.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TicketStatsModule } from '../ticket/ticket-stats.module.js';
import { MilestoneController } from './milestone.controller.js';
import { MilestoneRepository } from './milestone.repository.js';
import { MilestoneService } from './milestone.service.js';

@Module({
  imports: [ProjectRepositoryModule, TicketStatsModule, DocumentModule],
  controllers: [MilestoneController],
  providers: [MilestoneService, MilestoneRepository],
  exports: [MilestoneRepository],
})
export class MilestoneModule {}
