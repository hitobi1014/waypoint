import { Module } from '@nestjs/common';
import { DocumentRepository } from './document.repository.js';

/**
 * `DocumentRepository` 만 제공한다. 마일스톤, 프로젝트 쪽이 문서 연결을 끊거나 개수를 셀 때 쓰며,
 * 문서 서비스가 마일스톤을 참조하므로 순환을 피하려고 `DocumentModule` 과 분리했다.
 */
@Module({ providers: [DocumentRepository], exports: [DocumentRepository] })
export class DocumentRepositoryModule {}
