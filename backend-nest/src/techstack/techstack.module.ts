import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { TechStackController } from './techstack.controller.js';
import { TechStackRepository } from './techstack.repository.js';
import { TechStackService } from './techstack.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [TechStackController],
  providers: [TechStackService, TechStackRepository],
})
export class TechStackModule {}
