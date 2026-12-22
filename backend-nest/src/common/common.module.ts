import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, loadConfig } from '../config/app-config.js';
import { Clock, SystemClock } from './clock/clock.js';

/** 모든 모듈이 쓰는 공통 제공자: 설정, 시계 */
@Global()
@Module({
  providers: [
    { provide: APP_CONFIG, useFactory: () => loadConfig() },
    { provide: Clock, useClass: SystemClock },
  ],
  exports: [APP_CONFIG, Clock],
})
export class CommonModule {}
