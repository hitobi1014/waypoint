import { Module } from '@nestjs/common';
import { ProjectRepository } from './project.repository.js';

/**
 * `ProjectRepository` 만 제공한다. 프로젝트 상세는 마일스톤을, 마일스톤은 프로젝트를 참조하므로
 * 두 모듈이 서로를 import 하지 않고 이 모듈만 import 해서 순환을 피한다.
 */
@Module({ providers: [ProjectRepository], exports: [ProjectRepository] })
export class ProjectRepositoryModule {}
