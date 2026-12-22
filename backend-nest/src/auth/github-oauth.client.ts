import { Injectable, Inject } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { toGithubProfile, type GithubProfile } from './dto/github-profile.js';
import { OAuthErrorCode, OAuthFailure } from './oauth-error-code.js';

/** GitHub OAuth 와 통신한다. 테스트에서는 이 클래스를 가짜로 바꿔 끼운다 */
export abstract class GithubOAuthClient {
  abstract authorizeUrl(state: string, redirectUri: string): string;
  /** 인증 코드를 GitHub 프로필로 바꾼다. 실패하면 `OAuthFailure(GITHUB_ERROR)` */
  abstract fetchProfile(code: string, redirectUri: string): Promise<GithubProfile>;
}

const TIMEOUT_MS = 10_000;

@Injectable()
export class FetchGithubOAuthClient extends GithubOAuthClient {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  authorizeUrl(state: string, redirectUri: string): string {
    const params = new URLSearchParams({
      client_id: this.config.GITHUB_CLIENT_ID ?? '',
      redirect_uri: redirectUri,
      scope: 'read:user',
      state,
    });
    return `https://github.com/login/oauth/authorize?${params}`;
  }

  async fetchProfile(code: string, redirectUri: string): Promise<GithubProfile> {
    try {
      const accessToken = await this.exchangeCode(code, redirectUri);
      const profile = await this.fetchUser(accessToken);
      if (!profile)
        throw new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, 'GitHub 사용자 정보에 id 또는 login 이 없습니다');
      return profile;
    } catch (error) {
      if (error instanceof OAuthFailure) throw error;
      // 네트워크 오류, 시간 초과 등. 토큰이나 코드가 로그에 남지 않도록 원인 메시지만 담는다
      throw new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, `GitHub 통신 실패: ${(error as Error).message}`);
    }
  }

  private async exchangeCode(code: string, redirectUri: string): Promise<string> {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: this.config.GITHUB_CLIENT_ID,
        client_secret: this.config.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, `토큰 교환 HTTP ${response.status}`);

    // GitHub 은 코드가 잘못되어도 200 으로 { error: 'bad_verification_code' } 를 돌려준다
    const body = (await response.json()) as { access_token?: unknown; error?: unknown };
    if (typeof body.access_token !== 'string' || body.access_token === '') {
      throw new OAuthFailure(
        OAuthErrorCode.GITHUB_ERROR,
        `토큰 교환 실패: ${typeof body.error === 'string' ? body.error : 'access_token 없음'}`,
      );
    }
    return body.access_token;
  }

  private async fetchUser(accessToken: string): Promise<GithubProfile | null> {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'pms-backend',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new OAuthFailure(OAuthErrorCode.GITHUB_ERROR, `사용자 정보 HTTP ${response.status}`);
    return toGithubProfile((await response.json()) as Record<string, unknown>);
  }
}
