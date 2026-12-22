import { beforeEach, describe, expect, it } from 'vitest';
import { MutableClock } from '../../test/support/test-app.js';
import { BusinessException } from '../common/exception/business.exception.js';
import { LoginAttemptLimiter } from './login-attempt-limiter.js';

describe('LoginAttemptLimiter', () => {
  let clock: MutableClock;
  let limiter: LoginAttemptLimiter;

  beforeEach(() => {
    clock = new MutableClock(new Date('2026-01-01T00:00:00Z'));
    limiter = new LoginAttemptLimiter(clock);
  });

  const fail = (key: string, times: number) => Array.from({ length: times }, () => limiter.recordFailure(key));

  it('실패가 4번이면 아직 허용한다', () => {
    fail('ip', 4);
    expect(() => limiter.checkAllowed('ip')).not.toThrow();
  });

  it('실패가 5번이면 429 로 차단한다', () => {
    fail('ip', 5);
    expect(() => limiter.checkAllowed('ip')).toThrow(BusinessException);
    expect(() => limiter.checkAllowed('ip')).toThrow(
      expect.objectContaining({ errorCode: expect.objectContaining({ status: 429 }) }),
    );
  });

  it('다른 키에는 영향이 없다', () => {
    fail('a', 5);
    expect(() => limiter.checkAllowed('b')).not.toThrow();
  });

  it('10분이 지나면 다시 허용하고 횟수를 새로 센다', () => {
    fail('ip', 5);
    clock.set('2026-01-01T00:09:59Z');
    expect(() => limiter.checkAllowed('ip')).toThrow();
    clock.set('2026-01-01T00:10:00Z');
    expect(() => limiter.checkAllowed('ip')).not.toThrow();
    fail('ip', 1);
    expect(() => limiter.checkAllowed('ip')).not.toThrow();
  });

  it('성공으로 초기화하면 횟수가 지워진다', () => {
    fail('ip', 4);
    limiter.reset('ip');
    fail('ip', 4);
    expect(() => limiter.checkAllowed('ip')).not.toThrow();
  });
});
