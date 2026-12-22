import { describe, expect, it } from 'vitest';
import { findPgError, isForeignKeyViolation, isUniqueViolation } from './pg-errors.js';

const pgError = (code: string, constraint?: string) => Object.assign(new Error('pg'), { code, constraint, table: 't' });
/** Drizzle 은 드라이버 에러를 cause 에 담아 감싼다 */
const wrapped = (cause: Error) => Object.assign(new Error('Failed query'), { cause });

describe('pg 에러 판별', () => {
  it('cause 체인 안의 PostgreSQL 에러를 찾는다', () => {
    expect(findPgError(wrapped(pgError('23505', 'uk_x')))).toMatchObject({
      code: '23505',
      constraint: 'uk_x',
      table: 't',
    });
    expect(findPgError(wrapped(wrapped(pgError('23503'))))).toMatchObject({ code: '23503' });
  });

  it('PostgreSQL 에러가 아니면 undefined', () => {
    expect(findPgError(new Error('x'))).toBeUndefined();
    expect(findPgError(Object.assign(new Error('x'), { code: 'ECONNREFUSED' }))).toBeUndefined();
    expect(findPgError(null)).toBeUndefined();
    expect(findPgError('문자열')).toBeUndefined();
  });

  it('유니크 위반: 제약 이름을 주면 이름까지 확인한다', () => {
    const error = wrapped(pgError('23505', 'uk_project_tech_stacks_project_name'));
    expect(isUniqueViolation(error)).toBe(true);
    expect(isUniqueViolation(error, 'uk_project_tech_stacks_project_name')).toBe(true);
    expect(isUniqueViolation(error, 'other')).toBe(false);
    expect(isUniqueViolation(wrapped(pgError('23503')))).toBe(false);
  });

  it('외래키 위반', () => {
    expect(isForeignKeyViolation(wrapped(pgError('23503', 'fk_a')), 'fk_a')).toBe(true);
    expect(isForeignKeyViolation(wrapped(pgError('23505')))).toBe(false);
  });

  it('순환 cause 에서도 멈춘다', () => {
    const a: Error & { cause?: unknown } = new Error('a');
    a.cause = a;
    expect(findPgError(a)).toBeUndefined();
  });
});
