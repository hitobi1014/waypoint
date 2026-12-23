import type { ExpEventRow, ExpSourceType } from '../../db/schema/index.js';
import type { ItemCode } from '../achievement.js';

export interface ExpEventResponse {
  id: number;
  sourceType: ExpSourceType;
  sourceId: number;
  title: string;
  amount: number;
  awardedAt: Date;
  revokedAt: Date | null;
}

export const toExpEventResponse = (event: ExpEventRow): ExpEventResponse => ({
  id: event.id,
  sourceType: event.sourceType,
  sourceId: event.sourceId,
  title: event.title,
  amount: event.amount,
  awardedAt: event.awardedAt,
  revokedAt: event.revokedAt,
});

export interface ActivityDayResponse {
  date: string;
  count: number;
}

export interface UnseenLevelUp {
  fromLevel: number;
  toLevel: number;
}

/** 퀘스트 필드(`unseenQuests`)는 퀘스트 이슈에서 채운다. 그때까지 비어 있다 */
export interface PlayerStatsResponse {
  level: number;
  totalExp: number;
  expIntoLevel: number;
  expToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  completedTicketCount: number;
  mascotName: string;
  effectsEnabled: boolean;
  unseenLevelUp: UnseenLevelUp | null;
  /** code 는 칭호를 준 업적 code, name 은 칭호 이름 */
  title: { code: string; name: string } | null;
  equipment: { head: ItemCode | null; face: ItemCode | null; hand: ItemCode | null };
  achievementEarned: number;
  achievementTotal: number;
  unseenAchievements: Array<{ code: string; name: string }>;
  unseenQuests: Array<{ id: number; name: string; rewardExp: number }>;
}
