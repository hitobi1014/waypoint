import { Module } from '@nestjs/common';
import { TicketStatsRepository } from './ticket-stats.repository.js';

@Module({ providers: [TicketStatsRepository], exports: [TicketStatsRepository] })
export class TicketModule {}
