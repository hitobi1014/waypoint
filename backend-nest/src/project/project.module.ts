import { Module } from '@nestjs/common';
import { DocumentModule } from '../document/document.module.js';
import { MilestoneModule } from '../milestone/milestone.module.js';
import { TicketModule } from '../ticket/ticket.module.js';
import { ProjectRepositoryModule } from './project-repository.module.js';
import { ProjectController } from './project.controller.js';
import { ProjectService } from './project.service.js';

@Module({
  imports: [ProjectRepositoryModule, MilestoneModule, TicketModule, DocumentModule],
  controllers: [ProjectController],
  providers: [ProjectService],
})
export class ProjectModule {}
