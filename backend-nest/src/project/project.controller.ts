import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import {
  createProjectSchema,
  updateProjectSchema,
  type CreateProjectRequest,
  type UpdateProjectRequest,
} from './dto/project.schema.js';
import type { ProjectDetailResponse, ProjectListResponse, ProjectResponse } from './dto/project.response.js';
import { ProjectService } from './project.service.js';

@ApiTags('projects')
@Controller('api/projects')
export class ProjectController {
  constructor(private readonly projects: ProjectService) {}

  @Post()
  create(@Body({ schema: createProjectSchema }) request: CreateProjectRequest): Promise<ProjectResponse> {
    return this.projects.createProject(request);
  }

  @Get()
  list(): Promise<ProjectListResponse[]> {
    return this.projects.getAllProjects();
  }

  @Get(':id')
  get(@Param('id', new IntParamPipe()) id: number): Promise<ProjectDetailResponse> {
    return this.projects.getProjectById(id);
  }

  @Patch(':id')
  update(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: updateProjectSchema }) request: UpdateProjectRequest,
  ): Promise<ProjectResponse> {
    return this.projects.updateProject(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.projects.deleteProject(id);
  }
}
