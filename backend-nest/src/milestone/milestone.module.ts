import { Module } from '@nestjs/common';
import { DocumentRepositoryModule } from '../document/document-repository.module.js';
import { ExpModule } from '../player/exp.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TicketStatsModule } from '../ticket/ticket-stats.module.js';
import { MilestoneController } from './milestone.controller.js';
import { MilestoneRepository } from './milestone.repository.js';
import { MilestoneService } from './milestone.service.js';

@Module({
  imports: [ProjectRepositoryModule, TicketStatsModule, DocumentRepositoryModule, ExpModule],
  controllers: [MilestoneController],
  providers: [MilestoneService, MilestoneRepository],
  exports: [MilestoneRepository],
})
export class MilestoneModule {}
