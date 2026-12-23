import type { Quest } from '../quest.js';
import type { ProgressResponse } from './achievement.response.js';

export interface QuestResponse {
  code: string;
  name: string;
  rewardExp: number;
  progress: ProgressResponse;
  completedAt: Date | null;
}

export interface WeeklyQuestsResponse {
  weekStart: string;
  weekEnd: string;
  quests: QuestResponse[];
}

/** 달성한 퀘스트는 이후 조건이 깨져도 진행률을 가득 찬 것으로 보여준다 */
export const toQuestResponse = (quest: Quest, completedAt: Date | null, current: number): QuestResponse => ({
  code: quest.code,
  name: quest.displayName,
  rewardExp: quest.rewardExp,
  progress: { current: completedAt === null ? Math.min(current, quest.target) : quest.target, target: quest.target },
  completedAt,
});
