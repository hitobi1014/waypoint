import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.setup.js';
import { CommonModule } from '../src/common/common.module.js';
import { GlobalExceptionFilter } from '../src/common/exception/global-exception.filter.js';
import { ApiResponseInterceptor } from '../src/common/interceptor/api-response.interceptor.js';
import { buildLoggerParams } from '../src/common/logging/logger.config.js';
import { APP_CONFIG, loadConfig } from '../src/config/app-config.js';
import { DatabaseModule } from '../src/db/database.module.js';
import { HealthModule } from '../src/health/health.module.js';
import { createTestDb, type TestDb } from './support/test-db.js';

@Module({
  imports: [
    CommonModule,
    LoggerModule.forRoot(buildLoggerParams(loadConfig({ DATABASE_URL: 'postgres://x/y', LOG_LEVEL: 'silent' }))),
    HealthModule,
    DatabaseModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ApiResponseInterceptor },
  ],
})
class AppWithDatabase {}

async function createApp(databaseUrl: string): Promise<NestExpressApplication> {
  const config = loadConfig({ DATABASE_URL: databaseUrl, DB_SSL: 'off', APP_PROFILE: 'test', LOG_LEVEL: 'silent' });
  const module = await Test.createTestingModule({ imports: [AppWithDatabase] })
    .overrideProvider(APP_CONFIG)
    .useValue(config)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app, config);
  await app.init();
  return app;
}

describe('DatabaseModule + readiness', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
  });
  afterAll(async () => {
    await t.close();
  });

  it('DB 에 연결되면 readiness UP', async () => {
    const app = await createApp(t.url);
    try {
      const res = await request(app.getHttpServer()).get('/actuator/health/readiness').expect(200);
      expect(res.body).toEqual({ status: 'UP' });
    } finally {
      await app.close();
    }
  });

  it('DB 에 연결할 수 없으면 앱은 뜨지만 readiness 는 503 DOWN, liveness 는 UP', async () => {
    const app = await createApp('postgres://pms:pms@127.0.0.1:1/none');
    try {
      const readiness = await request(app.getHttpServer()).get('/actuator/health/readiness').expect(503);
      expect(readiness.body).toEqual({ status: 'DOWN' });
      await request(app.getHttpServer()).get('/actuator/health/liveness').expect(200);
    } finally {
      await app.close();
    }
  });
});
