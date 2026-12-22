import { Module } from '@nestjs/common';
import { LabelController } from './label.controller.js';
import { LabelRepository } from './label.repository.js';
import { LabelService } from './label.service.js';
import { TicketLabelRepository } from './ticket-label.repository.js';

@Module({
  controllers: [LabelController],
  providers: [LabelService, LabelRepository, TicketLabelRepository],
  exports: [LabelRepository, TicketLabelRepository],
})
export class LabelModule {}
