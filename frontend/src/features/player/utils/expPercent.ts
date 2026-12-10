import type { PlayerStats } from '@/features/player/types.ts';

export const getExpPercent = ({ expIntoLevel, expToNextLevel }: PlayerStats) =>
  (expIntoLevel / expToNextLevel) * 100;
