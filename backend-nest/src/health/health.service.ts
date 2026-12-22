import { Injectable } from '@nestjs/common';

export type ReadinessCheck = () => Promise<void>;

/**
 * readiness 점검 목록. 점검이 하나라도 실패하면 DOWN 이다.
 * DB 같은 외부 의존성은 연결되는 이슈에서 `register()` 로 등록한다.
 */
@Injectable()
export class HealthService {
  private readonly checks = new Map<string, ReadinessCheck>();

  register(name: string, check: ReadinessCheck): void {
    this.checks.set(name, check);
  }

  async isReady(): Promise<boolean> {
    const results = await Promise.allSettled([...this.checks.values()].map((check) => check()));
    return results.every((result) => result.status === 'fulfilled');
  }
}
