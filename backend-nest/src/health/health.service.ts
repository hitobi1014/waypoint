import { Injectable } from '@nestjs/common';

export type ReadinessCheck = () => Promise<void>;

const CHECK_TIMEOUT_MS = 3000;

function withTimeout(promise: Promise<void>, timeoutMs: number): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`readiness 점검이 ${timeoutMs}ms 안에 끝나지 않았습니다`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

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

  /** 점검 하나가 오래 걸려도 헬스체크가 매달리지 않도록 시간 제한을 둔다 */
  async isReady(timeoutMs = CHECK_TIMEOUT_MS): Promise<boolean> {
    const results = await Promise.allSettled([...this.checks.values()].map((check) => withTimeout(check(), timeoutMs)));
    return results.every((result) => result.status === 'fulfilled');
  }
}
