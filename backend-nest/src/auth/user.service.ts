import { Inject, Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { UnauthorizedException } from '../common/exception/business.exception.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { GithubProfile } from './dto/github-profile.js';
import { toMeResponse, type MeResponse } from './dto/me.response.js';
import { OAuthErrorCode, OAuthFailure } from './oauth-error-code.js';
import { UserRepository } from './user.repository.js';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async getMe(userId: number): Promise<MeResponse> {
    const user = await this.users.findById(userId);
    // 사용자가 삭제되면 세션도 함께 지워지지만, 그 사이에 들어온 요청은 로그인하지 않은 것으로 본다
    if (!user) throw new UnauthorizedException();
    return toMeResponse(user);
  }

  /** 허용된 GitHub 계정이면 사용자를 만들거나 프로필을 갱신하고 ID 를 돌려준다. 아니면 `OAuthFailure(NOT_ALLOWED)` */
  async loginWithGithub(profile: GithubProfile): Promise<number> {
    if (!this.config.ALLOWED_GITHUB_IDS.includes(profile.id)) {
      this.logger.warn(`허용되지 않은 GitHub 계정의 로그인 시도: id=${profile.id}, login=${profile.login}`);
      throw new OAuthFailure(OAuthErrorCode.NOT_ALLOWED);
    }
    return this.users.upsertGithubUser(profile, this.clock.now());
  }
}
