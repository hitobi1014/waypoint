import { Body, Controller, Delete, Get, HttpCode, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import { z } from 'zod';
import { configureApp } from '../../src/app.setup.js';
import { Clock } from '../../src/common/clock/clock.js';
import { CommonModule } from '../../src/common/common.module.js';
import { ValidationMessages } from '../../src/common/constant/validation-limits.js';
import { DuplicateResourceException, EntityNotFoundException } from '../../src/common/exception/business.exception.js';
import { GlobalExceptionFilter } from '../../src/common/exception/global-exception.filter.js';
import { ApiResponseInterceptor } from '../../src/common/interceptor/api-response.interceptor.js';
import { buildLoggerParams } from '../../src/common/logging/logger.config.js';
import { IntParamPipe } from '../../src/common/validation/param.pipes.js';
import { clearable, utf16Length } from '../../src/common/validation/schemas.js';
import { strictDate } from '../../src/common/validation/strict-date.js';
import { APP_CONFIG, loadConfig } from '../../src/config/app-config.js';
import { HealthModule } from '../../src/health/health.module.js';
import { HealthService } from '../../src/health/health.service.js';

/** 이 테스트 앱은 DB 에 연결하지 않으므로 형식만 맞는 값을 쓴다 */
const DUMMY_DATABASE_URL = 'postgres://localhost:5432/unused';

const updateSchema = z.object({
  title: z
    .string()
    .trim()
    .check(utf16Length({ min: 1, max: 10 })),
  dueDate: clearable(strictDate),
  password: z.string().optional(),
  content: z
    .string()
    .check(utf16Length({ max: 5 }))
    .optional(),
});

/** 공통 규약(응답 래퍼, 예외 처리, 검증)을 확인하기 위한 테스트 전용 컨트롤러 */
@Controller('t')
class TestController {
  @Get('ok')
  ok() {
    return { a: 1 };
  }
  @Get('empty')
  empty() {
    return null;
  }
  @Post('created')
  created(@Body({ schema: updateSchema }) body: z.output<typeof updateSchema>) {
    return body;
  }
  @Patch('replace')
  replace(@Body({ schema: updateSchema }) body: z.output<typeof updateSchema>) {
    return body;
  }
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', new IntParamPipe(ValidationMessages.TICKET_ID_POSITIVE)) _id: number) {}
  @Get('int/:id')
  int(@Param('id', new IntParamPipe(ValidationMessages.TICKET_ID_POSITIVE)) id: number) {
    return { id };
  }
  @Get('query')
  query(@Query('projectId', new IntParamPipe()) projectId: number) {
    return { projectId };
  }
  @Get('missing')
  missing() {
    throw EntityNotFoundException.project(3);
  }
  @Get('duplicate')
  duplicate() {
    throw DuplicateResourceException.techStackName('React');
  }
  @Get('boom')
  boom() {
    throw new Error('db password=secret leaked');
  }
}

@Module({
  imports: [
    CommonModule,
    LoggerModule.forRoot(buildLoggerParams(loadConfig({ DATABASE_URL: DUMMY_DATABASE_URL, LOG_LEVEL: 'silent' }))),
    HealthModule,
  ],
  controllers: [TestController],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ApiResponseInterceptor },
  ],
})
class TestAppModule {}

/** 시각을 고정하거나 옮길 수 있는 시계 */
export class MutableClock extends Clock {
  constructor(private current: Date = new Date('2026-01-01T00:00:00Z')) {
    super();
  }
  now(): Date {
    return new Date(this.current);
  }
  set(instant: Date | string): void {
    this.current = new Date(instant);
  }
}

export interface TestApp {
  app: NestExpressApplication;
  clock: MutableClock;
  health: HealthService;
}

export async function createTestApp(env: Record<string, string> = {}): Promise<TestApp> {
  const config = loadConfig({ DATABASE_URL: DUMMY_DATABASE_URL, APP_PROFILE: 'test', ...env });
  const clock = new MutableClock();
  const module = await Test.createTestingModule({ imports: [TestAppModule] })
    .overrideProvider(APP_CONFIG)
    .useValue(config)
    .overrideProvider(Clock)
    .useValue(clock)
    .compile();

  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app, config);
  await app.init();
  return { app, clock, health: app.get(HealthService) };
}
