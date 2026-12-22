import { Inject, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { Clock } from '../common/clock/clock.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { SESSION_COOKIE_NAME, SESSION_TOUCH_INTERVAL_MS, SESSION_TTL_MS } from './auth.constants.js';
import { clearCookie, readCookie, setCookie } from './cookies.js';
import { SessionRepository } from './session.repository.js';
import type { UserPrincipal } from './user-principal.js';

/** 쿠키의 세션 ID 로는 DB 를 직접 찾지 못하게, DB 에는 SHA-256 해시만 둔다 */
export const hashSessionId = (sessionId: string): string => createHash('sha256').update(sessionId).digest('hex');

/**
 * DB 에 저장하는 로그인 세션. 서버를 재시작하거나 인스턴스가 바뀌어도 로그인이 유지된다.
 *  - 세션 ID: 추측할 수 없는 난수 32바이트 (base64url)
 *  - 유휴 만료 7일. 사용할 때마다 쓰지 않고 1시간에 한 번만 만료 시각과 쿠키를 연장한다
 *  - 로그인할 때는 항상 새 세션을 만든다 (세션 고정 공격 방지)
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async create(userId: number, res: Response): Promise<void> {
    const now = this.clock.now();
    const sessionId = randomBytes(32).toString('base64url');

    await this.sessions.deleteExpired(now);
    await this.sessions.insert({
      idHash: hashSessionId(sessionId),
      userId,
      now,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    });
    this.writeCookie(res, sessionId);
  }

  /** 요청의 세션 쿠키로 로그인한 사용자를 찾는다. 없거나 만료되었으면 undefined */
  async authenticate(req: Request, res: Response): Promise<UserPrincipal | undefined> {
    const sessionId = readCookie(req, SESSION_COOKIE_NAME);
    if (!sessionId) return undefined;

    const now = this.clock.now();
    const idHash = hashSessionId(sessionId);
    const session = await this.sessions.findActive(idHash, now);
    if (!session) return undefined;

    if (now.getTime() - session.lastAccessedAt.getTime() >= SESSION_TOUCH_INTERVAL_MS) {
      await this.sessions.touch(idHash, now, new Date(now.getTime() + SESSION_TTL_MS));
      this.writeCookie(res, sessionId);
    }
    return { userId: session.userId };
  }

  /** 서버의 세션을 지우고 쿠키를 만료시킨다. 세션이 없어도 성공한다 */
  async destroy(req: Request, res: Response): Promise<void> {
    const sessionId = readCookie(req, SESSION_COOKIE_NAME);
    if (sessionId) await this.sessions.delete(hashSessionId(sessionId));
    clearCookie(res, SESSION_COOKIE_NAME, { httpOnly: true, secure: this.config.SESSION_COOKIE_SECURE });
  }

  private writeCookie(res: Response, sessionId: string): void {
    setCookie(res, SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      secure: this.config.SESSION_COOKIE_SECURE,
      maxAge: SESSION_TTL_MS,
    });
  }
}
