import { Injectable } from '@nestjs/common';
import { BusinessException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { Clock } from '../common/clock/clock.js';

/**
 * 로그인 실패 횟수 제한. 인스턴스 메모리에 보관하므로 인스턴스마다 따로 센다.
 * 운영에서는 꺼져 있는 테스트 로그인에만 쓰기 때문에 이 정도로 충분하다.
 */
@Injectable()
export class LoginAttemptLimiter {
  static readonly MAX_FAILURES = 5;
  static readonly WINDOW_MS = 10 * 60 * 1000;

  private readonly failures = new Map<string, { count: number; windowStart: number }>();

  constructor(private readonly clock: Clock) {}

  checkAllowed(key: string): void {
    const attempts = this.failures.get(key);
    if (attempts && !this.isExpired(attempts) && attempts.count >= LoginAttemptLimiter.MAX_FAILURES) {
      throw new BusinessException(ErrorCode.TOO_MANY_LOGIN_ATTEMPTS);
    }
  }

  recordFailure(key: string): void {
    for (const [otherKey, attempts] of this.failures) {
      if (this.isExpired(attempts)) this.failures.delete(otherKey);
    }
    const current = this.failures.get(key);
    this.failures.set(key, current ? { ...current, count: current.count + 1 } : { count: 1, windowStart: this.now() });
  }

  reset(key: string): void {
    this.failures.delete(key);
  }

  private now = () => this.clock.now().getTime();
  private isExpired = (attempts: { windowStart: number }) =>
    this.now() >= attempts.windowStart + LoginAttemptLimiter.WINDOW_MS;
}
