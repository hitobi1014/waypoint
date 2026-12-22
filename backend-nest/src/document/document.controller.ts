import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ValidationMessages } from '../common/constant/validation-limits.js';
import { IntParamPipe, OptionalPositiveIntPipe } from '../common/validation/param.pipes.js';
import type { DocumentListResponse, DocumentResponse } from './dto/document.response.js';
import {
  createDocumentSchema,
  updateDocumentSchema,
  type CreateDocumentRequest,
  type UpdateDocumentRequest,
} from './dto/document.schema.js';
import { DocumentService } from './document.service.js';

@ApiTags('documents')
@Controller('api/documents')
export class DocumentController {
  constructor(private readonly documents: DocumentService) {}

  @Get()
  list(
    @Query('projectId', new IntParamPipe(ValidationMessages.PROJECT_ID_POSITIVE)) projectId: number,
    @Query('milestoneId', new OptionalPositiveIntPipe()) milestoneId: number | undefined,
  ): Promise<DocumentListResponse[]> {
    return this.documents.getDocuments(projectId, milestoneId);
  }

  @Get(':id')
  get(@Param('id', new IntParamPipe()) id: number): Promise<DocumentResponse> {
    return this.documents.getDocument(id);
  }

  @Post()
  create(@Body({ schema: createDocumentSchema }) request: CreateDocumentRequest): Promise<DocumentResponse> {
    return this.documents.createDocument(request);
  }

  @Patch(':id')
  update(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: updateDocumentSchema }) request: UpdateDocumentRequest,
  ): Promise<DocumentResponse> {
    return this.documents.updateDocument(id, request);
  }

  @Put(':id/pin')
  pin(@Param('id', new IntParamPipe()) id: number): Promise<DocumentResponse> {
    return this.documents.pinDocument(id);
  }

  @Delete(':id/pin')
  unpin(@Param('id', new IntParamPipe()) id: number): Promise<DocumentResponse> {
    return this.documents.unpinDocument(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.documents.deleteDocument(id);
  }

  @Patch(':id/restore')
  restore(@Param('id', new IntParamPipe()) id: number): Promise<DocumentResponse> {
    return this.documents.restoreDocument(id);
  }
}
