import { describe, expect, it } from 'vitest';
import { ErrorCode } from './error-code.js';

describe('ErrorCode', () => {
  it('code 문자열이 중복되지 않는다', () => {
    const codes = Object.values(ErrorCode).map((definition) => definition.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('기존 서버와 계약이 같은 대표 코드', () => {
    expect(ErrorCode.INVALID_INPUT_VALUE).toMatchObject({ status: 400, code: 'INVALID_INPUT' });
    expect(ErrorCode.TECH_STACK_DUPLICATE).toMatchObject({ status: 409, code: 'TECH_STACK_DUPLICATE' });
    expect(ErrorCode.INTERNAL_SERVER_ERROR).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' });
  });
});
