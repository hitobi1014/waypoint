import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../auth/decorators.js';
import { RawResponse } from '../common/interceptor/api-response.interceptor.js';
import { HealthService } from './health.service.js';

/**
 * 헬스체크. 응답은 `ApiResponse` 로 감싸지 않고 `{ "status": "UP" }` 형식으로 내려준다 (기존 actuator 와 같다).
 *  - liveness: 프로세스가 살아 있는지만 본다
 *  - readiness: 등록된 의존성(DB 등)까지 확인한다
 */
@ApiExcludeController()
@Public()
@RawResponse()
@Controller('actuator/health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  async overall(@Res({ passthrough: true }) res: Response) {
    return this.readiness(res);
  }

  @Get('liveness')
  liveness() {
    return { status: 'UP' };
  }

  @Get('readiness')
  async readiness(@Res({ passthrough: true }) res: Response) {
    const ready = await this.health.isReady();
    res.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return { status: ready ? 'UP' : 'DOWN' };
  }
}
