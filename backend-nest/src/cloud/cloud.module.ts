import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../project/project-repository.module.js';
import { CloudController } from './cloud.controller.js';
import { CloudRepository } from './cloud.repository.js';
import { CloudService } from './cloud.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [CloudController],
  providers: [CloudService, CloudRepository],
})
export class CloudModule {}
