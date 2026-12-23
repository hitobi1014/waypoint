import { Module } from '@nestjs/common';
import { TicketStatsModule } from '../ticket/ticket-stats.module.js';
import { ExpEventRepository } from './exp-event.repository.js';
import { ExpService } from './exp.service.js';

/** EXP 지급과 회수. 티켓, 마일스톤 서비스가 상태를 바꿀 때 쓴다 (조회 API 는 `PlayerModule`) */
@Module({
  imports: [TicketStatsModule],
  providers: [ExpService, ExpEventRepository],
  exports: [ExpService, ExpEventRepository],
})
export class ExpModule {}
