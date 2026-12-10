import type { ItemCode } from '@/components/pixel/mascot/items.ts';

export type Reward =
  | { type: 'TITLE'; name: string }
  | { type: 'ITEM'; itemCode: ItemCode; name: string }
  | { type: 'EXP'; amount: number };

/** 숨김 + 미획득이면 name 은 "???", progress 와 reward 는 null. code 는 화면에 보이지 않는다 */
export interface Achievement {
  code: string;
  name: string;
  description: string;
  hidden: boolean;
  earnedAt: string | null;
  progress: { current: number; target: number } | null;
  reward: Reward | null;
}
