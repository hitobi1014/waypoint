import { Inject, Injectable } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { UserPrincipal } from './user-principal.js';
import { UserRepository } from './user.repository.js';

const BEARER = /^Bearer +(\S+)$/i;

/**
 * 브라우저가 아닌 프로그램이 쓰는 API 키 인증 (`Authorization: Bearer <키>`).
 *  - 키 원문은 서버에 없다. 설정(`API_KEY_SHA256`)에는 SHA-256 해시만 둔다. 비어 있으면 꺼진다
 *  - 허용된 GitHub 계정(`ALLOWED_GITHUB_IDS`)의 권한으로 동작한다
 */
@Injectable()
export class ApiKeyService {
  constructor(
    private readonly users: UserRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** 요청이 올바른 API 키를 가졌는지. 브라우저는 다른 사이트에서 이 헤더를 붙일 수 없으므로 CSRF 검사를 대신한다 */
  isValid(req: Request): boolean {
    const expected = this.config.API_KEY_SHA256;
    const key = BEARER.exec(req.get('authorization') ?? '')?.[1];
    if (!expected || !key) return false;
    return timingSafeEqual(createHash('sha256').update(key).digest(), Buffer.from(expected, 'hex'));
  }

  /** 키가 없거나 틀리거나, 계정이 아직 한 번도 로그인하지 않았으면 undefined */
  async authenticate(req: Request): Promise<UserPrincipal | undefined> {
    if (!this.isValid(req)) return undefined;
    const user = await this.users.findByGithubId(this.config.ALLOWED_GITHUB_IDS[0]);
    return user && { userId: user.id };
  }
}
