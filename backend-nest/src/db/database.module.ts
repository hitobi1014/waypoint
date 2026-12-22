import { Global, Inject, Module, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import type pg from 'pg';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { HealthService } from '../health/health.service.js';
import { createDatabase, createPool, DATABASE, PG_POOL } from './database.js';
import { TransactionManager } from './transaction-manager.js';

@Global()
@Module({
  providers: [
    { provide: PG_POOL, useFactory: (config: AppConfig) => createPool(config), inject: [APP_CONFIG] },
    {
      provide: DATABASE,
      useFactory: (pool: pg.Pool, config: AppConfig) =>
        createDatabase(pool, config.LOG_LEVEL === 'debug' || config.LOG_LEVEL === 'trace'),
      inject: [PG_POOL, APP_CONFIG],
    },
    TransactionManager,
  ],
  exports: [DATABASE, TransactionManager],
})
export class DatabaseModule implements OnModuleInit, OnApplicationShutdown {
  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    private readonly health: HealthService,
  ) {}

  onModuleInit(): void {
    // readiness: DB 에 실제로 쿼리가 되는지 확인한다
    this.health.register('db', async () => {
      await this.pool.query('SELECT 1');
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
