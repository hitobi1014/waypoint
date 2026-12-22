import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import type { LabelResponse } from './dto/label.response.js';
import { labelSchema, type LabelRequest } from './dto/label.schema.js';
import { LabelService } from './label.service.js';

@ApiTags('labels')
@Controller('api/labels')
export class LabelController {
  constructor(private readonly labels: LabelService) {}

  @Get()
  list(): Promise<LabelResponse[]> {
    return this.labels.getLabels();
  }

  @Post()
  create(@Body({ schema: labelSchema }) request: LabelRequest): Promise<LabelResponse> {
    return this.labels.createLabel(request);
  }

  @Patch(':id')
  update(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: labelSchema }) request: LabelRequest,
  ): Promise<LabelResponse> {
    return this.labels.updateLabel(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.labels.deleteLabel(id);
  }
}
