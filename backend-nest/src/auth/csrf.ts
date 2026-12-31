import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { BusinessException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { isFeedbackIntake } from '../common/http/feedback-intake.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { ApiKeyService } from './api-key.service.js';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from './auth.constants.js';
import { readCookie, setCookie } from './cookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;

const safeEqual = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * CSRF 방어 (double submit cookie).
 *  - 모든 응답에 `XSRF-TOKEN` 쿠키가 없으면 발급한다 (JS 가 읽어야 하므로 HttpOnly 가 아니다)
 *  - 변경 요청(POST, PUT, PATCH, DELETE)은 `X-XSRF-TOKEN` 헤더가 쿠키와 같아야 한다. 아니면 403 CSRF_TOKEN_INVALID
 *  - 로그인 때 토큰을 새로 발급한다 (`rotate`)
 *  - 올바른 API 키가 있는 요청은 검사하지 않는다 (브라우저가 자동으로 보내는 쿠키에 기대지 않는다)
 *  - 앱이 보내는 의견 접수(`POST /api/feedback`)는 검사하지 않는다 (쿠키도 로그인도 쓰지 않는 공개 경로다)
 * 인증보다 먼저 검사하므로 로그인하지 않은 요청도 대상이다.
 */
@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  constructor(
    private readonly apiKeys: ApiKeyService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  use(req: Request, res: Response, next: NextFunction): void {
    if (isFeedbackIntake(req) || this.apiKeys.isValid(req)) return next();

    let token = readCookie(req, CSRF_COOKIE_NAME);
    if (!token || !TOKEN_FORMAT.test(token)) {
      token = this.issue(res);
    }

    if (!SAFE_METHODS.has(req.method)) {
      const header = req.get(CSRF_HEADER_NAME);
      if (!header || !safeEqual(header, token)) {
        throw new BusinessException(ErrorCode.CSRF_TOKEN_INVALID);
      }
    }
    next();
  }

  /** 새 토큰을 발급해 쿠키로 내려준다 */
  issue(res: Response): string {
    const token = randomBytes(32).toString('base64url');
    setCookie(res, CSRF_COOKIE_NAME, token, { httpOnly: false, secure: this.config.SESSION_COOKIE_SECURE });
    return token;
  }
}
