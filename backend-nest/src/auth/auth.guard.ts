import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { UnauthorizedException } from '../common/exception/business.exception.js';
import { IS_PUBLIC } from './decorators.js';
import { SessionService } from './session.service.js';

/**
 * 전역 인증 가드. `@Public()` 이 아닌 모든 경로는 로그인한 세션이 있어야 한다.
 * 미인증은 리다이렉트가 아니라 401 + ApiResponse 로 응답한다.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const principal = await this.sessions.authenticate(req, http.getResponse<Response>());
    if (!principal) throw new UnauthorizedException();

    req.principal = principal;
    return true;
  }
}
