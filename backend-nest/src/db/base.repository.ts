import type { Executor } from './database.js';
import type { TransactionManager } from './transaction-manager.js';

/** 레포지토리의 공통 부모. 쿼리는 항상 `this.db` 로 실행해야 호출자의 트랜잭션에 참여한다. */
export abstract class BaseRepository {
  protected constructor(private readonly transactions: TransactionManager) {}

  protected get db(): Executor {
    return this.transactions.current;
  }
}
