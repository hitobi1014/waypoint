import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { BusinessException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { toMeResponse, type MeResponse } from './dto/me.response.js';
import { LoginAttemptLimiter } from './login-attempt-limiter.js';
import { hashPassword, verifyPassword } from './password-hasher.js';
import { UserRepository } from './user.repository.js';

export const MAX_PASSWORD_BYTES = 72;

@Injectable()
export class TestLoginService {
  /** 아이디가 없을 때도 같은 시간이 걸리도록 비교할 해시 */
  private dummyHash?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly limiter: LoginAttemptLimiter,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /** @returns 로그인한 사용자. 아이디나 비밀번호가 틀리면 401 INVALID_CREDENTIALS, 실패가 많으면 429 */
  async login(username: string, password: string, clientKey: string): Promise<MeResponse> {
    this.limiter.checkAllowed(clientKey);

    const user = await this.users.findTestUser(username);
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    // 길이 제한을 넘는 비밀번호는 해시를 비교하지 않고 실패로 본다
    const matches = Buffer.byteLength(password) <= MAX_PASSWORD_BYTES && (await verifyPassword(password, hash));

    if (!user || !matches) {
      this.limiter.recordFailure(clientKey);
      throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
    }

    this.limiter.reset(clientKey);
    await this.transactions.run(() => this.users.recordLogin(user.id, this.clock.now()));
    return toMeResponse(user);
  }

  private getDummyHash(): Promise<string> {
    return (this.dummyHash ??= hashPassword('dummy-password'));
  }
}
