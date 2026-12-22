import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ValidationMessages } from '../common/constant/validation-limits.js';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import type { TechStackResponse, TechStackSuggestionResponse } from './dto/techstack.response.js';
import {
  createTechStackSchema,
  updateTechStackSchema,
  type CreateTechStackRequest,
  type UpdateTechStackRequest,
} from './dto/techstack.schema.js';
import { TechStackService } from './techstack.service.js';

@ApiTags('tech-stacks')
@Controller('api/tech-stacks')
export class TechStackController {
  constructor(private readonly techStacks: TechStackService) {}

  @Get()
  list(
    @Query('projectId', new IntParamPipe(ValidationMessages.PROJECT_ID_POSITIVE)) projectId: number,
  ): Promise<TechStackResponse[]> {
    return this.techStacks.getTechStacks(projectId);
  }

  @Get('suggestions')
  suggestions(
    @Query('projectId', new IntParamPipe(ValidationMessages.PROJECT_ID_POSITIVE)) projectId: number,
    @Query('query') query: string | undefined,
  ): Promise<TechStackSuggestionResponse[]> {
    return this.techStacks.getSuggestions(projectId, query ?? '');
  }

  @Post()
  create(@Body({ schema: createTechStackSchema }) request: CreateTechStackRequest): Promise<TechStackResponse> {
    return this.techStacks.createTechStack(request);
  }

  @Patch(':id')
  update(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: updateTechStackSchema }) request: UpdateTechStackRequest,
  ): Promise<TechStackResponse> {
    return this.techStacks.updateTechStack(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.techStacks.deleteTechStack(id);
  }
}
