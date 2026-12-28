import { Module, RequestMethod, type DynamicModule, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { isTestLoginEnabled, type AppConfig } from '../config/app-config.js';
import { ApiKeyService } from './api-key.service.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { CsrfMiddleware } from './csrf.js';
import { FetchGithubOAuthClient, GithubOAuthClient } from './github-oauth.client.js';
import { LoginAttemptLimiter } from './login-attempt-limiter.js';
import { SessionRepository } from './session.repository.js';
import { SessionService } from './session.service.js';
import { TestAccountSeeder } from './test-account.seeder.js';
import { TestLoginController } from './test-login.controller.js';
import { TestLoginService } from './test-login.service.js';
import { UserRepository } from './user.repository.js';
import { UserService } from './user.service.js';

/**
 * 인증: GitHub OAuth 로그인, 세션(DB), API 키, CSRF, 전역 인증 가드.
 * 테스트 로그인은 운영에서 완전히 꺼야 하므로, 켜지 않은 환경에서는 컨트롤러와 서비스를 아예 등록하지 않는다.
 */
@Module({})
export class AuthModule implements NestModule {
  static forRoot(config: AppConfig): DynamicModule {
    const testLogin = isTestLoginEnabled(config);
    return {
      module: AuthModule,
      controllers: testLogin ? [AuthController, TestLoginController] : [AuthController],
      providers: [
        UserRepository,
        UserService,
        SessionRepository,
        SessionService,
        ApiKeyService,
        CsrfMiddleware,
        { provide: GithubOAuthClient, useClass: FetchGithubOAuthClient },
        { provide: APP_GUARD, useClass: AuthGuard },
        ...(testLogin ? [TestLoginService, LoginAttemptLimiter, TestAccountSeeder] : []),
      ],
      exports: [UserRepository, UserService],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    // 인증보다 먼저, 존재하지 않는 경로를 포함한 모든 요청에 적용한다
    consumer.apply(CsrfMiddleware).forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}
