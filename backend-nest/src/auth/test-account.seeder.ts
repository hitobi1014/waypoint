import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { hashPassword, verifyPassword } from './password-hasher.js';
import { UserRepository } from './user.repository.js';

/** 설정값으로 테스트 계정을 만들거나 비밀번호를 갱신한다. 해시가 git 에 남지 않도록 마이그레이션을 쓰지 않는다 */
@Injectable()
export class TestAccountSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(TestAccountSeeder.name);

  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const username = this.config.TEST_LOGIN_USERNAME;
    const password = this.config.TEST_LOGIN_PASSWORD;

    const existing = await this.users.findTestUser(username);
    if (existing?.passwordHash && (await verifyPassword(password, existing.passwordHash))) return;

    await this.users.upsertTestUser(username, await hashPassword(password), this.clock.now());
    this.logger.warn(`테스트 계정을 ${existing ? '비밀번호 갱신' : '생성'}했습니다: ${username}`);
  }
}
