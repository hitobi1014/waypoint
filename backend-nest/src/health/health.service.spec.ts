import { describe, expect, it } from 'vitest';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  it('등록된 점검이 없으면 ready', async () => {
    expect(await new HealthService().isReady()).toBe(true);
  });

  it('모든 점검이 성공하면 ready', async () => {
    const health = new HealthService();
    health.register('a', async () => undefined);
    health.register('b', async () => undefined);
    expect(await health.isReady()).toBe(true);
  });

  it('하나라도 실패하면 not ready', async () => {
    const health = new HealthService();
    health.register('ok', async () => undefined);
    health.register('db', async () => {
      throw new Error('down');
    });
    expect(await health.isReady()).toBe(false);
  });

  it('시간 제한을 넘기면 실패로 본다', async () => {
    const health = new HealthService();
    health.register('slow', () => new Promise(() => undefined));
    expect(await health.isReady(50)).toBe(false);
  });

  it('같은 이름으로 다시 등록하면 교체한다', async () => {
    const health = new HealthService();
    health.register('db', async () => {
      throw new Error('down');
    });
    health.register('db', async () => undefined);
    expect(await health.isReady()).toBe(true);
  });
});
