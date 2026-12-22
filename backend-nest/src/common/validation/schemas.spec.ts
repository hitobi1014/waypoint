import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { clearable, utf16Length } from './schemas.js';

describe('utf16Length', () => {
  const schema = z.string().check(utf16Length({ min: 1, max: 4 }));

  it('코드 유닛 기준으로 센다 (이모지 = 2)', () => {
    expect(schema.safeParse('😀😀').success).toBe(true); // 4
    expect(schema.safeParse('😀😀a').success).toBe(false); // 5
  });

  it('경계값', () => {
    expect(schema.safeParse('').success).toBe(false);
    expect(schema.safeParse('a').success).toBe(true);
    expect(schema.safeParse('abcd').success).toBe(true);
    expect(schema.safeParse('abcde').success).toBe(false);
  });

  it('Zod 기본 max 는 코드포인트 기준이라 다르다 (그래서 이 헬퍼가 필요하다)', () => {
    expect(z.string().max(4).safeParse('😀😀a').success).toBe(true);
  });
});

describe('clearable', () => {
  const schema = clearable(z.string());

  it('생략과 null 은 모두 null', () => {
    expect(schema.parse(undefined)).toBeNull();
    expect(schema.parse(null)).toBeNull();
  });

  it('값은 그대로', () => {
    expect(schema.parse('x')).toBe('x');
  });
});
