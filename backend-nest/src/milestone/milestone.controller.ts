import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { UserPrincipal } from '../auth/user-principal.js';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import type { MilestoneResponse } from './dto/milestone.response.js';
import {
  createMilestoneSchema,
  updateMilestoneSchema,
  type CreateMilestoneRequest,
  type UpdateMilestoneRequest,
} from './dto/milestone.schema.js';
import { MilestoneService } from './milestone.service.js';

@ApiTags('milestones')
@Controller('api/milestones')
export class MilestoneController {
  constructor(private readonly milestones: MilestoneService) {}

  @Get()
  list(@Query('projectId', new IntParamPipe()) projectId: number): Promise<MilestoneResponse[]> {
    return this.milestones.getMilestones(projectId);
  }

  @Post()
  create(@Body({ schema: createMilestoneSchema }) request: CreateMilestoneRequest): Promise<MilestoneResponse> {
    return this.milestones.createMilestone(request);
  }

  @Patch(':id')
  update(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: updateMilestoneSchema }) request: UpdateMilestoneRequest,
    @CurrentUser() principal: UserPrincipal,
  ): Promise<MilestoneResponse> {
    return this.milestones.updateMilestone(id, request, principal.userId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.milestones.deleteMilestone(id);
  }
}
