import { Controller, Get, HttpCode, Inject, Logger, NotFoundException, Post, Req, Res } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { randomBytes } from 'node:crypto';
import { timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { RawResponse } from '../common/interceptor/api-response.interceptor.js';
import { APP_CONFIG, FRONTEND_URL_DEFAULT, isGithubLoginEnabled, type AppConfig } from '../config/app-config.js';
import {
  AUTH_PATH_PREFIX,
  GITHUB_CALLBACK_PATH,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_MS,
} from './auth.constants.js';
import { clearCookie, readCookie, setCookie } from './cookies.js';
import { CsrfMiddleware } from './csrf.js';
import { CurrentUser, Public } from './decorators.js';
import type { MeResponse } from './dto/me.response.js';
import { GithubOAuthClient } from './github-oauth.client.js';
import { fromGithubError, OAuthErrorCode, OAuthFailure } from './oauth-error-code.js';
import { SessionService } from './session.service.js';
import type { UserPrincipal } from './user-principal.js';
import { UserService } from './user.service.js';

interface CallbackQuery {
  code?: string;
  state?: string;
  error?: string;
}

const STATE_COOKIE_PATH = AUTH_PATH_PREFIX;

const sameValue = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** 로그아웃(`POST /api/auth/logout`)도 여기서 처리한다 */
@ApiTags('auth')
@Controller(AUTH_PATH_PREFIX.slice(1))
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly users: UserService,
    private readonly sessions: SessionService,
    private readonly csrf: CsrfMiddleware,
    private readonly github: GithubOAuthClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** 브라우저가 페이지 이동으로 호출한다. state 를 쿠키에 저장하고 GitHub 로그인 화면으로 보낸다 */
  @Public()
  @RawResponse()
  @ApiExcludeEndpoint()
  @Get('github')
  startGithubLogin(@Req() req: Request, @Res() res: Response): void {
    if (!isGithubLoginEnabled(this.config)) throw new NotFoundException();

    const state = randomBytes(32).toString('base64url');
    setCookie(res, OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      secure: this.config.SESSION_COOKIE_SECURE,
      maxAge: OAUTH_STATE_TTL_MS,
      path: STATE_COOKIE_PATH,
    });
    res.redirect(302, this.github.authorizeUrl(state, this.redirectUri(req)));
  }

  /**
   * GitHub 가 돌려보내는 곳. 성공하면 세션을 만들고 프론트의 `/` 로, 실패하면 `/login?error=코드` 로 보낸다.
   * 인증은 세션 쿠키로 유지되므로 URL 에 아무것도 싣지 않는다.
   */
  @Public()
  @RawResponse()
  @ApiExcludeEndpoint()
  @Get('github/callback')
  async githubCallback(@Req() req: Request, @Res() res: Response): Promise<void> {
    if (!isGithubLoginEnabled(this.config)) throw new NotFoundException();

    const query = req.query as CallbackQuery;
    const expectedState = readCookie(req, OAUTH_STATE_COOKIE_NAME);
    // state 는 한 번만 쓸 수 있다
    clearCookie(res, OAUTH_STATE_COOKIE_NAME, {
      httpOnly: true,
      secure: this.config.SESSION_COOKIE_SECURE,
      path: STATE_COOKIE_PATH,
    });

    try {
      if (typeof query.error === 'string')
        throw new OAuthFailure(fromGithubError(query.error), `GitHub 오류: ${query.error}`);
      if (!expectedState || typeof query.state !== 'string' || !sameValue(expectedState, query.state)) {
        throw new OAuthFailure(OAuthErrorCode.INVALID_STATE);
      }
      if (typeof query.code !== 'string' || query.code === '') {
        throw new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, '인증 코드가 없습니다');
      }

      const profile = await this.github.fetchProfile(query.code, this.redirectUri(req));
      const userId = await this.users.loginWithGithub(profile);
      await this.sessions.create(userId, res);
      this.csrf.issue(res);

      res.redirect(302, `${this.frontendUrl()}/`);
    } catch (error) {
      const code = error instanceof OAuthFailure ? error.code : OAuthErrorCode.SERVER_ERROR;
      if (error instanceof OAuthFailure) {
        this.logger.warn(`GitHub 로그인 실패: 응답코드=${code}, message=${error.message}`);
      } else {
        this.logger.error('GitHub 로그인 처리 실패', error instanceof Error ? error.stack : String(error));
      }
      res.redirect(302, `${this.frontendUrl()}/login?error=${code}`);
    }
  }

  @Get('me')
  me(@CurrentUser() principal: UserPrincipal): Promise<MeResponse> {
    return this.users.getMe(principal.userId);
  }

  /** 세션이 없어도 204. CSRF 토큰은 필요하다 */
  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.sessions.destroy(req, res);
  }

  private frontendUrl(): string {
    return this.config.FRONTEND_URL ?? FRONTEND_URL_DEFAULT;
  }

  /** GitHub 앱에 등록한 콜백 주소. 지정하지 않으면 요청의 주소로 만든다 (프록시 뒤에서는 TRUST_PROXY 가 필요하다) */
  private redirectUri(req: Request): string {
    return this.config.GITHUB_REDIRECT_URI ?? `${req.protocol}://${req.get('host')}${GITHUB_CALLBACK_PATH}`;
  }
}
