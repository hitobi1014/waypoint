import { Module } from '@nestjs/common';
import { DocumentModule } from '../document/document.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TicketModule } from '../ticket/ticket.module.js';
import { MilestoneController } from './milestone.controller.js';
import { MilestoneRepository } from './milestone.repository.js';
import { MilestoneService } from './milestone.service.js';

@Module({
  imports: [ProjectRepositoryModule, TicketModule, DocumentModule],
  controllers: [MilestoneController],
  providers: [MilestoneService, MilestoneRepository],
  exports: [MilestoneRepository],
})
export class MilestoneModule {}
