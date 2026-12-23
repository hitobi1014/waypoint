import type { Achievement, Reward } from '../achievement.js';

export interface ProgressResponse {
  current: number;
  target: number;
}

export interface AchievementResponse {
  code: string;
  name: string;
  description: string;
  hidden: boolean;
  earnedAt: Date | null;
  progress: ProgressResponse | null;
  reward: Reward | null;
}

/**
 * 숨김 업적은 획득 전까지 이름, 설명, 진행률, 보상을 가린다.
 * 획득한 업적은 이후 조건이 깨져도 진행률을 가득 찬 것으로 보여준다.
 */
export function toAchievementResponse(
  achievement: Achievement,
  earnedAt: Date | null,
  current: number,
): AchievementResponse {
  const masked = achievement.hidden && earnedAt === null;
  const shown = earnedAt === null ? Math.min(current, achievement.target) : achievement.target;
  return {
    code: achievement.code,
    name: masked ? '???' : achievement.displayName,
    description: masked ? '숨겨진 업적' : achievement.description,
    hidden: achievement.hidden,
    earnedAt,
    progress: masked ? null : { current: shown, target: achievement.target },
    reward: masked ? null : achievement.reward,
  };
}
