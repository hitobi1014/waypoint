import { describe, expect, it } from 'vitest';
import { isGithubLoginEnabled, isTestLoginEnabled, loadConfig } from './app-config.js';

/** prod(기본 프로필)에서 필수인 값을 모두 채운 환경 */
const BASE = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/pms',
  FRONTEND_URL: 'https://app.example.com/',
  GITHUB_CLIENT_ID: 'client-id',
  GITHUB_CLIENT_SECRET: 'client-secret',
  ALLOWED_GITHUB_IDS: '66252942',
};

describe('loadConfig', () => {
  it('기본값은 가장 안전한 prod, DB 는 암호화 연결', () => {
    expect(loadConfig(BASE)).toMatchObject({
      APP_PROFILE: 'prod',
      PORT: 8080,
      TRUST_PROXY: false,
      LOG_LEVEL: 'info',
      DB_POOL_SIZE: 5,
      DB_SSL: 'require',
      DB_STATEMENT_TIMEOUT_MS: 30_000,
    });
  });

  it('인증 설정: 프론트 주소의 끝 /, 허용 GitHub ID 목록, 쿠키 Secure 기본값', () => {
    const config = loadConfig({ ...BASE, ALLOWED_GITHUB_IDS: ' 66252942, 123 ,' });
    expect(config.FRONTEND_URL).toBe('https://app.example.com');
    expect(config.ALLOWED_GITHUB_IDS).toEqual([66252942, 123]);
    expect(config.SESSION_COOKIE_SECURE).toBe(true);
    expect(config.TEST_LOGIN_ENABLED).toBe(false);
  });

  it('의견 프록시 비밀값은 비워 두거나 32자 이상으로 지정한다', () => {
    expect(loadConfig({ ...BASE, FEEDBACK_PROXY_SECRET: '' }).FEEDBACK_PROXY_SECRET).toBeUndefined();
    expect(loadConfig({ ...BASE, FEEDBACK_PROXY_SECRET: 's'.repeat(32) }).FEEDBACK_PROXY_SECRET).toBe('s'.repeat(32));
    expect(() => loadConfig({ ...BASE, FEEDBACK_PROXY_SECRET: 'short' })).toThrow('FEEDBACK_PROXY_SECRET');
  });

  it('R2 는 비워 두거나 네 값을 모두 지정한다', () => {
    expect(loadConfig({ ...BASE, R2_ENDPOINT: '', R2_BUCKET: '' }).R2_BUCKET).toBeUndefined();
    const r2 = {
      R2_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
      R2_BUCKET: 'bucket',
      R2_ACCESS_KEY_ID: 'id',
      R2_SECRET_ACCESS_KEY: 'secret',
    };
    expect(loadConfig({ ...BASE, ...r2 })).toMatchObject(r2);
    expect(() => loadConfig({ ...BASE, ...r2, R2_SECRET_ACCESS_KEY: '' })).toThrow(/R2_SECRET_ACCESS_KEY/);
  });

  it('prod 에서는 프론트 주소, GitHub OAuth 앱, 허용 ID 가 필수', () => {
    for (const key of ['FRONTEND_URL', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'ALLOWED_GITHUB_IDS'] as const) {
      const { [key]: _removed, ...rest } = BASE;
      expect(() => loadConfig(rest), key).toThrow(new RegExp(key));
    }
  });

  it('prod 가 아니면 GitHub 설정 없이도 뜬다 (테스트 로그인만 쓰는 로컬)', () => {
    const config = loadConfig({ DATABASE_URL: BASE.DATABASE_URL, APP_PROFILE: 'local' });
    expect(config.GITHUB_CLIENT_ID).toBeUndefined();
    expect(isGithubLoginEnabled(config)).toBe(false);
  });

  it('GitHub 클라이언트 ID 와 시크릿은 함께 지정해야 한다', () => {
    expect(() => loadConfig({ DATABASE_URL: BASE.DATABASE_URL, APP_PROFILE: 'dev', GITHUB_CLIENT_ID: 'x' })).toThrow(
      /GITHUB_CLIENT_SECRET/,
    );
  });

  it('허용 GitHub ID 는 숫자여야 한다 (로그인 이름이 아니다)', () => {
    expect(() => loadConfig({ ...BASE, ALLOWED_GITHUB_IDS: 'octocat' })).toThrow(/ALLOWED_GITHUB_IDS/);
  });

  it('API 키는 SHA-256 해시로만 받고, 허용 계정이 하나일 때만 켤 수 있다', () => {
    const hash = 'a'.repeat(64);
    expect(loadConfig({ ...BASE, API_KEY_SHA256: hash }).API_KEY_SHA256).toBe(hash);
    expect(loadConfig({ ...BASE, API_KEY_SHA256: '' }).API_KEY_SHA256).toBeUndefined();
    expect(() => loadConfig({ ...BASE, API_KEY_SHA256: 'plain-key' })).toThrow(/API_KEY_SHA256/);
    expect(() => loadConfig({ ...BASE, API_KEY_SHA256: hash, ALLOWED_GITHUB_IDS: '1,2' })).toThrow(/API_KEY_SHA256/);
  });

  describe('테스트 로그인', () => {
    const local = { DATABASE_URL: BASE.DATABASE_URL, APP_PROFILE: 'local', TEST_LOGIN_ENABLED: 'true' };

    it('local/dev 에서 켜면 계정 정보가 필요하다', () => {
      expect(() => loadConfig(local)).toThrow(/TEST_LOGIN_USERNAME[\s\S]*TEST_LOGIN_PASSWORD/);
      const config = loadConfig({ ...local, TEST_LOGIN_USERNAME: 'tester', TEST_LOGIN_PASSWORD: 'pw' });
      expect(isTestLoginEnabled(config)).toBe(true);
    });

    it('비밀번호는 72바이트를 넘을 수 없다', () => {
      expect(() => loadConfig({ ...local, TEST_LOGIN_USERNAME: 't', TEST_LOGIN_PASSWORD: '가'.repeat(25) })).toThrow(
        /72/,
      );
    });

    it('prod/test 프로필에서는 켜도 동작하지 않는다 (운영에서 켜지지 않는다)', () => {
      const prod = loadConfig({
        ...BASE,
        TEST_LOGIN_ENABLED: 'true',
        TEST_LOGIN_USERNAME: 't',
        TEST_LOGIN_PASSWORD: 'p',
      });
      expect(isTestLoginEnabled(prod)).toBe(false);
      const test = loadConfig({ DATABASE_URL: BASE.DATABASE_URL, APP_PROFILE: 'test', TEST_LOGIN_ENABLED: 'true' });
      expect(isTestLoginEnabled(test)).toBe(false);
    });
  });

  it('DATABASE_URL 은 필수이고 postgres 주소여야 한다', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ DATABASE_URL: 'jdbc:postgresql://localhost/pms' })).toThrow(/DATABASE_URL/);
    expect(loadConfig({ ...BASE, DATABASE_URL: 'postgresql://localhost/pms' }).DATABASE_URL).toBe(
      'postgresql://localhost/pms',
    );
  });

  it('DB 설정을 환경변수로 바꾼다', () => {
    expect(loadConfig({ ...BASE, DB_POOL_SIZE: '2', DB_SSL: 'off' })).toMatchObject({ DB_POOL_SIZE: 2, DB_SSL: 'off' });
    expect(() => loadConfig({ ...BASE, DB_SSL: 'maybe' })).toThrow(/DB_SSL/);
    expect(() => loadConfig({ ...BASE, DB_POOL_SIZE: '0' })).toThrow(/DB_POOL_SIZE/);
  });

  it('PORT 는 문자열 환경변수를 숫자로 읽는다', () => {
    expect(loadConfig({ ...BASE, PORT: '3000' }).PORT).toBe(3000);
  });

  it.each([
    ['true', true],
    ['false', false],
    ['1', 1],
  ])('TRUST_PROXY=%s', (raw, expected) => {
    expect(loadConfig({ ...BASE, TRUST_PROXY: raw }).TRUST_PROXY).toBe(expected);
  });

  it('잘못된 값은 어떤 환경변수가 문제인지 알려주며 실패한다', () => {
    expect(() => loadConfig({ ...BASE, APP_PROFILE: 'staging', PORT: 'abc' })).toThrow(/APP_PROFILE[\s\S]*PORT/);
  });
});
