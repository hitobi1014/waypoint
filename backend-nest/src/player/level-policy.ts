/** 누적 EXP 로 레벨을 계산한다. 레벨 L 에서 다음 레벨까지 `100 + (L - 1) * 50` (누적 EXP = 25(L-1)(L+2)) */
export const FIRST_LEVEL = 1;

const FIRST_STEP = 100;
const STEP_INCREMENT = 50;

export interface LevelProgress {
  level: number;
  /** 현재 레벨에서 쌓인 EXP */
  expIntoLevel: number;
  /** 현재 레벨에서 다음 레벨까지 필요한 전체 EXP */
  expToNextLevel: number;
}

export function progressOf(totalExp: number): LevelProgress {
  let level = FIRST_LEVEL;
  let remaining = totalExp;
  let step = FIRST_STEP;
  while (remaining >= step) {
    remaining -= step;
    step += STEP_INCREMENT;
    level++;
  }
  return { level, expIntoLevel: remaining, expToNextLevel: step };
}
