import { describe, expect, it } from 'vitest';
import { progressOf } from './level-policy.js';

describe('레벨 계산', () => {
  it('기록이 없으면 LV1, 다음까지 100', () => {
    expect(progressOf(0)).toEqual({ level: 1, expIntoLevel: 0, expToNextLevel: 100 });
  });

  it('누적 확인값에서 레벨이 오르고, 1 모자라면 이전 레벨이다', () => {
    const thresholds: Array<[number, number]> = [
      [2, 100],
      [3, 250],
      [5, 700],
      [10, 2700],
      [12, 3850],
      [20, 10450],
      [30, 23200],
    ];
    for (const [level, total] of thresholds) {
      expect(progressOf(total)).toEqual({ level, expIntoLevel: 0, expToNextLevel: 100 + (level - 1) * 50 });
      expect(progressOf(total - 1).level).toBe(level - 1);
    }
  });

  it('레벨 L 에 필요한 누적 EXP 는 25(L-1)(L+2) 이다', () => {
    for (let level = 1; level <= 60; level++) {
      const total = 25 * (level - 1) * (level + 2);
      expect(progressOf(total).level).toBe(level);
      if (total > 0) expect(progressOf(total - 1).level).toBe(level - 1);
    }
  });
});
