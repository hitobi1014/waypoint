import { Controller, Get, Module, Post, type ModuleMetadata } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import { configureApp } from '../../src/app.setup.js';
import { Clock } from '../../src/common/clock/clock.js';
import { CommonModule } from '../../src/common/common.module.js';
import { GlobalExceptionFilter } from '../../src/common/exception/global-exception.filter.js';
import { ApiResponseInterceptor } from '../../src/common/interceptor/api-response.interceptor.js';
import { buildLoggerParams } from '../../src/common/logging/logger.config.js';
import { AuthModule } from '../../src/auth/auth.module.js';
import { CurrentUser, Public } from '../../src/auth/decorators.js';
import type { GithubProfile } from '../../src/auth/dto/github-profile.js';
import { GithubOAuthClient } from '../../src/auth/github-oauth.client.js';
import type { UserPrincipal } from '../../src/auth/user-principal.js';
import { APP_CONFIG, loadConfig } from '../../src/config/app-config.js';
import { DatabaseModule } from '../../src/db/database.module.js';
import { HealthModule } from '../../src/health/health.module.js';
import { Browser } from './browser.js';
import { MutableClock } from './test-app.js';
import type { TestDb } from './test-db.js';
import { testEnv } from './test-env.js';

/** 가짜 GitHub. 호출 기록을 남기고, 지정한 프로필이나 에러를 돌려준다 */
export class FakeGithub extends GithubOAuthClient {
  profile: GithubProfile = { id: 1001, login: 'octocat', name: '옥토캣', avatarUrl: 'https://avatars.test/1.png' };
  failure?: Error;
  readonly calls: Array<{ code: string; redirectUri: string }> = [];

  authorizeUrl(state: string, redirectUri: string): string {
    return `https://github.test/authorize?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  }

  fetchProfile(code: string, redirectUri: string): Promise<GithubProfile> {
    this.calls.push({ code, redirectUri });
    return this.failure ? Promise.reject(this.failure) : Promise.resolve(this.profile);
  }
}

@Controller('t')
class ProbeController {
  @Get('secret')
  secret(@CurrentUser() principal: UserPrincipal) {
    return principal;
  }

  @Public()
  @Get('open')
  open() {
    return { open: true };
  }

  @Post('write')
  write() {
    return { written: true };
  }
}

export const DEFAULT_AUTH_ENV = {
  APP_PROFILE: 'dev',
  DB_SSL: 'off',
  SESSION_COOKIE_SECURE: 'false',
  FRONTEND_URL: 'http://front.test',
  GITHUB_CLIENT_ID: 'client-id',
  GITHUB_CLIENT_SECRET: 'client-secret',
  ALLOWED_GITHUB_IDS: '1001',
  TEST_LOGIN_ENABLED: 'true',
  TEST_LOGIN_USERNAME: 'tester',
  TEST_LOGIN_PASSWORD: 'correct-password',
};

export interface AuthApp {
  app: NestExpressApplication;
  clock: MutableClock;
  github: FakeGithub;
  /** 새 브라우저(쿠키 보관함) */
  browser(): Browser;
  close(): Promise<void>;
}

/** 실제 DB 에 연결된 인증 모듈 + 확인용 컨트롤러를 가진 앱을 만든다. 같은 DB 로 여러 번 만들면 "서버 재시작"을 흉내 낼 수 있다 */
export async function createAuthApp(
  db: TestDb,
  env: Record<string, string> = {},
  clock = new MutableClock(),
  /** 확인할 도메인 모듈 */
  modules: NonNullable<ModuleMetadata['imports']> = [],
): Promise<AuthApp> {
  const config = loadConfig(testEnv({ ...DEFAULT_AUTH_ENV, DATABASE_URL: db.url, ...env }));
  const github = new FakeGithub();

  @Module({
    imports: [
      CommonModule,
      LoggerModule.forRoot(buildLoggerParams(config)),
      HealthModule,
      DatabaseModule,
      AuthModule.forRoot(config),
      ...modules,
    ],
    controllers: [ProbeController],
    providers: [
      { provide: APP_FILTER, useClass: GlobalExceptionFilter },
      { provide: APP_INTERCEPTOR, useClass: ApiResponseInterceptor },
    ],
  })
  class AuthTestModule {}

  const module = await Test.createTestingModule({ imports: [AuthTestModule] })
    .overrideProvider(APP_CONFIG)
    .useValue(config)
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(GithubOAuthClient)
    .useValue(github)
    .compile();

  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app, config);
  await app.init();
  await app.listen(0, '127.0.0.1');

  return {
    app,
    clock,
    github,
    browser: () => new Browser(app.getHttpServer()),
    close: () => app.close(),
  };
}

/** 테스트 계정으로 로그인한 브라우저 (CSRF 토큰과 세션 쿠키를 가진다) */
export async function loginAsTester(app: AuthApp): Promise<Browser> {
  const browser = app.browser();
  await browser.get('/t/open'); // XSRF-TOKEN 쿠키를 받는다
  const res = await browser.post('/api/auth/test-login', {
    body: { username: DEFAULT_AUTH_ENV.TEST_LOGIN_USERNAME, password: DEFAULT_AUTH_ENV.TEST_LOGIN_PASSWORD },
  });
  if (res.status !== 200) throw new Error(`테스트 로그인 실패: ${res.status}`);
  return browser;
}
