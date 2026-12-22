import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AUTH_PATH_PREFIX } from './auth.constants.js';
import { CsrfMiddleware } from './csrf.js';
import { Public } from './decorators.js';
import type { MeResponse } from './dto/me.response.js';
import { testLoginSchema, type TestLoginRequest } from './dto/test-login.schema.js';
import { SessionService } from './session.service.js';
import { TestLoginService } from './test-login.service.js';

/** local/dev 프로필에서 설정으로 켠 경우에만 모듈에 등록된다. 꺼진 환경에서는 404 가 된다 */
@ApiTags('auth')
@Controller(AUTH_PATH_PREFIX.slice(1))
export class TestLoginController {
  constructor(
    private readonly testLogin: TestLoginService,
    private readonly sessions: SessionService,
    private readonly csrf: CsrfMiddleware,
  ) {}

  @Public()
  @Post('test-login')
  @HttpCode(200)
  async login(
    @Body({ schema: testLoginSchema }) body: TestLoginRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MeResponse> {
    const me = await this.testLogin.login(body.username, body.password, req.ip ?? 'unknown');
    await this.sessions.create(me.id, res);
    this.csrf.issue(res); // 로그인하면 CSRF 토큰도 새로 발급한다
    return me;
  }
}
