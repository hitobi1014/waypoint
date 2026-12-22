import { describe, expect, it } from 'vitest';
import { loadConfig } from './app-config.js';

const BASE = { DATABASE_URL: 'postgres://u:p@localhost:5432/pms' };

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

  it('DATABASE_URL 은 필수이고 postgres 주소여야 한다', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
    expect(() => loadConfig({ DATABASE_URL: 'jdbc:postgresql://localhost/pms' })).toThrow(/DATABASE_URL/);
    expect(loadConfig({ DATABASE_URL: 'postgresql://localhost/pms' }).DATABASE_URL).toBe('postgresql://localhost/pms');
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
