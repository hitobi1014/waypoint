import { Module } from '@nestjs/common';
import { LabelModule } from '../label/label.module.js';
import { ExpModule } from '../player/exp.module.js';
import { MilestoneModule } from '../milestone/milestone.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TicketController } from './ticket.controller.js';
import { TicketRepository } from './ticket.repository.js';
import { TicketService } from './ticket.service.js';

/** 티켓 CRUD. 프로젝트, 마일스톤 화면용 읽기 집계는 `TicketStatsModule` 에 있다 */
@Module({
  imports: [ProjectRepositoryModule, MilestoneModule, LabelModule, ExpModule],
  controllers: [TicketController],
  providers: [TicketService, TicketRepository],
  exports: [TicketService],
})
export class TicketModule {}
