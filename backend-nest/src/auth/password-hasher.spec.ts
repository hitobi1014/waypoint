import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password-hasher.js';

describe('password-hasher', () => {
  it('맞는 비밀번호만 통과한다', async () => {
    const hash = await hashPassword('correct-password');
    expect(await verifyPassword('correct-password', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
    expect(await verifyPassword('', hash)).toBe(false);
  });

  it('같은 비밀번호도 해시가 매번 다르다 (salt)', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('해시에 비밀번호 원문이 들어 있지 않다', async () => {
    expect(await hashPassword('super-secret-pw')).not.toContain('super-secret-pw');
  });

  it('알 수 없는 형식(기존 서버의 bcrypt 등)과 깨진 해시는 일치하지 않는다', async () => {
    expect(await verifyPassword('pw', '{bcrypt}$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012')).toBe(
      false,
    );
    expect(await verifyPassword('pw', '{scrypt}')).toBe(false);
    expect(await verifyPassword('pw', '{scrypt}zz$')).toBe(false);
    expect(await verifyPassword('pw', 'plain')).toBe(false);
  });
});
