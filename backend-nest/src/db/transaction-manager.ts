import { Inject, Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DATABASE, type Database, type Executor, type Transaction } from './database.js';

export interface TransactionOptions {
  /** 읽기 전용 트랜잭션. 쓰기를 시도하면 DB 가 거부한다 */
  readOnly?: boolean;
}

/**
 * 트랜잭션 전파 (Spring `@Transactional` 대응).
 *
 * - `run(fn)`: 이미 트랜잭션이 있으면 그 안에 참여하고(REQUIRED), 없으면 새로 시작한다.
 *   fn 이 예외를 던지면 롤백하고, 정상 반환하면 커밋한다.
 * - `requireActive()`: 호출자의 트랜잭션이 없으면 예외 (MANDATORY). EXP/업적/퀘스트 서비스처럼
 *   "호출한 서비스의 트랜잭션 안에서만 쓰는" 코드의 진입점에서 부른다.
 * - `current`: 레포지토리가 쿼리를 실행할 대상. 트랜잭션 안이면 그 트랜잭션, 밖이면 풀의 연결.
 *
 * 트랜잭션은 AsyncLocalStorage 로 `await` 체인을 따라 전달된다. 따라서 `await` 하지 않고 던져 둔 작업
 * (fire-and-forget)은 트랜잭션이 끝난 뒤에 실행될 수 있으니 트랜잭션 안에서 만들지 않는다.
 */
@Injectable()
export class TransactionManager {
  private readonly storage = new AsyncLocalStorage<Transaction>();

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  get current(): Executor {
    return this.storage.getStore() ?? this.db;
  }

  get isActive(): boolean {
    return this.storage.getStore() !== undefined;
  }

  requireActive(): Transaction {
    const transaction = this.storage.getStore();
    if (!transaction) {
      throw new Error('트랜잭션 안에서 호출해야 합니다 (TransactionManager.run 으로 감싸세요)');
    }
    return transaction;
  }

  async run<T>(fn: () => Promise<T>, options: TransactionOptions = {}): Promise<T> {
    if (this.isActive) return fn();
    return this.db.transaction(
      (transaction) => this.storage.run(transaction, fn),
      options.readOnly ? { accessMode: 'read only' } : undefined,
    );
  }
}
