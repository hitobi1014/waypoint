import { Module } from '@nestjs/common';
import { DocumentLabelRepository } from './document-label.repository.js';
import { LabelController } from './label.controller.js';
import { LabelRepository } from './label.repository.js';
import { LabelService } from './label.service.js';
import { TicketLabelRepository } from './ticket-label.repository.js';

@Module({
  controllers: [LabelController],
  providers: [LabelService, LabelRepository, TicketLabelRepository, DocumentLabelRepository],
  exports: [LabelRepository, TicketLabelRepository, DocumentLabelRepository],
})
export class LabelModule {}
