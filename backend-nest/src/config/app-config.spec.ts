import { describe, expect, it } from 'vitest';
import { loadConfig } from './app-config.js';

describe('loadConfig', () => {
  it('기본값은 가장 안전한 prod', () => {
    expect(loadConfig({})).toMatchObject({ APP_PROFILE: 'prod', PORT: 8080, TRUST_PROXY: false, LOG_LEVEL: 'info' });
  });

  it('PORT 는 문자열 환경변수를 숫자로 읽는다', () => {
    expect(loadConfig({ PORT: '3000' }).PORT).toBe(3000);
  });

  it.each([
    ['true', true],
    ['false', false],
    ['1', 1],
  ])('TRUST_PROXY=%s', (raw, expected) => {
    expect(loadConfig({ TRUST_PROXY: raw }).TRUST_PROXY).toBe(expected);
  });

  it('잘못된 값은 어떤 환경변수가 문제인지 알려주며 실패한다', () => {
    expect(() => loadConfig({ APP_PROFILE: 'staging', PORT: 'abc' })).toThrow(/APP_PROFILE[\s\S]*PORT/);
  });
});
