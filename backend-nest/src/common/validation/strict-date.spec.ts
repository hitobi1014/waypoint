import { describe, expect, it } from 'vitest';
import { isValidIsoDate, strictDate } from './strict-date.js';

describe('strictDate', () => {
  it.each(['2026-10-23', '2024-02-29', '0001-01-01'])('%s 는 허용', (value) => {
    expect(strictDate.safeParse(value).success).toBe(true);
  });

  it.each([
    '2026-10-22T15:00:00.000Z',
    '2026-10-22T15:00:00',
    '2026-10-22 ',
    '2026-02-30',
    '2025-02-29',
    '2026-13-01',
    '2026-1-1',
    '20261022',
    '',
  ])('%j 는 거부', (value) => {
    expect(strictDate.safeParse(value).success).toBe(false);
    expect(isValidIsoDate(value)).toBe(false);
  });

  it('문자열이 아니면 거부', () => {
    expect(strictDate.safeParse(20261022).success).toBe(false);
    expect(strictDate.safeParse(null).success).toBe(false);
  });
});
