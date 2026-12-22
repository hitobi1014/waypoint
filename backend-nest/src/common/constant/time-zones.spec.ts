import { describe, expect, it } from 'vitest';
import { MutableClock } from '../../../test/support/test-app.js';
import { SERVICE_ZONE, todayInServiceZone, toServiceDate } from './time-zones.js';

describe('서비스 시간대', () => {
  it('기준은 Asia/Seoul', () => {
    expect(SERVICE_ZONE).toBe('Asia/Seoul');
  });

  it('UTC 15:00 이후는 서울에서는 다음 날이다', () => {
    expect(toServiceDate(new Date('2026-10-22T14:59:59Z'))).toBe('2026-10-22');
    expect(toServiceDate(new Date('2026-10-22T15:00:00Z'))).toBe('2026-10-23');
  });

  it('연말/월말 경계', () => {
    expect(toServiceDate(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
    expect(toServiceDate(new Date('2026-02-28T15:00:00Z'))).toBe('2026-03-01');
  });

  it('todayInServiceZone 은 주입된 시계를 쓴다', () => {
    const clock = new MutableClock(new Date('2026-10-22T14:00:00Z'));
    expect(todayInServiceZone(clock)).toBe('2026-10-22');
    clock.set('2026-10-22T16:00:00Z');
    expect(todayInServiceZone(clock)).toBe('2026-10-23');
  });
});
