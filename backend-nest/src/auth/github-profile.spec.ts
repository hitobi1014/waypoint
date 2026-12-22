import { describe, expect, it } from 'vitest';
import { toGithubProfile } from './dto/github-profile.js';
import { fromGithubError, OAuthErrorCode } from './oauth-error-code.js';

describe('toGithubProfile', () => {
  it('필수 값(id, login)이 있으면 프로필을 만든다', () => {
    expect(toGithubProfile({ id: 66252942, login: 'octocat', name: '옥토캣', avatar_url: 'https://a/1.png' })).toEqual({
      id: 66252942,
      login: 'octocat',
      name: '옥토캣',
      avatarUrl: 'https://a/1.png',
    });
  });

  it('선택 값이 없거나 문자열이 아니면 null', () => {
    expect(toGithubProfile({ id: 1, login: 'x', name: null, avatar_url: 5 })).toEqual({
      id: 1,
      login: 'x',
      name: null,
      avatarUrl: null,
    });
  });

  it.each([
    [{ login: 'x' }],
    [{ id: 1 }],
    [{ id: '1', login: 'x' }],
    [{ id: 1.5, login: 'x' }],
    [{ id: 1, login: '' }],
    [{ id: 2 ** 60, login: 'x' }],
  ])('필수 값이 올바르지 않으면 null: %j', (attributes) => {
    expect(toGithubProfile(attributes)).toBeNull();
  });
});

describe('fromGithubError', () => {
  it('GitHub 의 에러 코드를 프론트용 코드로 바꾼다', () => {
    expect(fromGithubError('access_denied')).toBe(OAuthErrorCode.ACCESS_DENIED);
    expect(fromGithubError('redirect_uri_mismatch')).toBe(OAuthErrorCode.GITHUB_ERROR);
    expect(fromGithubError('anything')).toBe(OAuthErrorCode.GITHUB_ERROR);
  });

  it('프론트로 보내는 값은 정해진 목록뿐이다', () => {
    expect(Object.values(OAuthErrorCode).sort()).toEqual(
      ['access_denied', 'github_error', 'invalid_state', 'not_allowed', 'server_error'].sort(),
    );
  });
});
