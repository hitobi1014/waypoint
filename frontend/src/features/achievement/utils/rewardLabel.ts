import type { Reward } from '@/features/achievement/types.ts';

export const getRewardLabel = (reward: Reward) => {
  if (reward.type === 'TITLE') return `칭호: ${reward.name}`;
  if (reward.type === 'ITEM') return `아이템: ${reward.name}`;
  return `EXP ${reward.amount}`;
};
