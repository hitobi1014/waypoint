import { Module } from '@nestjs/common';
import { DocumentRepository } from './document.repository.js';

@Module({ providers: [DocumentRepository], exports: [DocumentRepository] })
export class DocumentModule {}
