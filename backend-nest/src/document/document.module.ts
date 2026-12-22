import { Module } from '@nestjs/common';
import { LabelModule } from '../label/label.module.js';
import { MilestoneModule } from '../milestone/milestone.module.js';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { DocumentRepositoryModule } from './document-repository.module.js';
import { DocumentController } from './document.controller.js';
import { DocumentService } from './document.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectRepositoryModule, MilestoneModule, LabelModule],
  controllers: [DocumentController],
  providers: [DocumentService],
})
export class DocumentModule {}
