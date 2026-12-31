import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IntParamPipe } from '../common/validation/param.pipes.js';
import { CloudService } from './cloud.service.js';
import type { CloudAccountResponse, CloudOverviewResponse, CloudUsageResponse } from './dto/cloud.response.js';
import {
  cloudAccountSchema,
  cloudUsageSchema,
  type CloudAccountRequest,
  type CloudUsageRequest,
} from './dto/cloud.schema.js';

@ApiTags('cloud')
@Controller('api/cloud')
export class CloudController {
  constructor(private readonly cloud: CloudService) {}

  /** 계정과 사용 항목 전체. 한 화면에서 함께 쓴다 */
  @Get()
  overview(): Promise<CloudOverviewResponse> {
    return this.cloud.getOverview();
  }

  @Post('accounts')
  createAccount(@Body({ schema: cloudAccountSchema }) request: CloudAccountRequest): Promise<CloudAccountResponse> {
    return this.cloud.createAccount(request);
  }

  @Patch('accounts/:id')
  updateAccount(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: cloudAccountSchema }) request: CloudAccountRequest,
  ): Promise<CloudAccountResponse> {
    return this.cloud.updateAccount(id, request);
  }

  @Delete('accounts/:id')
  @HttpCode(204)
  removeAccount(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.cloud.deleteAccount(id);
  }

  @Post('usages')
  createUsage(@Body({ schema: cloudUsageSchema }) request: CloudUsageRequest): Promise<CloudUsageResponse> {
    return this.cloud.createUsage(request);
  }

  @Patch('usages/:id')
  updateUsage(
    @Param('id', new IntParamPipe()) id: number,
    @Body({ schema: cloudUsageSchema }) request: CloudUsageRequest,
  ): Promise<CloudUsageResponse> {
    return this.cloud.updateUsage(id, request);
  }

  @Delete('usages/:id')
  @HttpCode(204)
  removeUsage(@Param('id', new IntParamPipe()) id: number): Promise<void> {
    return this.cloud.deleteUsage(id);
  }
}
