import { Module } from '@nestjs/common';
import { TicketStatsRepository } from './ticket-stats.repository.js';

@Module({ providers: [TicketStatsRepository], exports: [TicketStatsRepository] })
/** 프로젝트, 마일스톤 화면이 쓰는 읽기 집계. 티켓 CRUD(`TicketModule`)와 분리해 모듈 순환을 피한다 */
export class TicketStatsModule {}
