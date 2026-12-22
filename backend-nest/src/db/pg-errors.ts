/** PostgreSQL 에러 코드 (https://www.postgresql.org/docs/current/errcodes-appendix.html) */
export const PgErrorCode = {
  UNIQUE_VIOLATION: '23505',
  FOREIGN_KEY_VIOLATION: '23503',
  CHECK_VIOLATION: '23514',
  SERIALIZATION_FAILURE: '40001',
  DEADLOCK_DETECTED: '40P01',
} as const;

export interface PgErrorInfo {
  code: string;
  constraint?: string;
  table?: string;
  detail?: string;
}

/**
 * 던져진 에러에서 PostgreSQL 에러를 찾는다. Drizzle 은 드라이버 에러를 `DrizzleQueryError` 로 감싸고
 * 원본을 `cause` 에 두므로 cause 체인을 따라간다.
 */
export function findPgError(error: unknown): PgErrorInfo | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current !== null && typeof current === 'object'; depth++) {
    const candidate = current as {
      code?: unknown;
      constraint?: unknown;
      table?: unknown;
      detail?: unknown;
      cause?: unknown;
    };
    if (typeof candidate.code === 'string' && /^[0-9A-Z]{5}$/.test(candidate.code)) {
      return {
        code: candidate.code,
        constraint: typeof candidate.constraint === 'string' ? candidate.constraint : undefined,
        table: typeof candidate.table === 'string' ? candidate.table : undefined,
        detail: typeof candidate.detail === 'string' ? candidate.detail : undefined,
      };
    }
    current = candidate.cause;
  }
  return undefined;
}

const matches = (error: unknown, code: string, constraint?: string): boolean => {
  const info = findPgError(error);
  return info?.code === code && (constraint === undefined || info.constraint === constraint);
};

/** 유니크 제약 위반인가? `constraint` 를 주면 그 제약(또는 유니크 인덱스) 이름까지 확인한다 */
export const isUniqueViolation = (error: unknown, constraint?: string): boolean =>
  matches(error, PgErrorCode.UNIQUE_VIOLATION, constraint);

export const isForeignKeyViolation = (error: unknown, constraint?: string): boolean =>
  matches(error, PgErrorCode.FOREIGN_KEY_VIOLATION, constraint);
