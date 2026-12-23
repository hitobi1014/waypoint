import type { ExpEventRow, ExpSourceType } from '../../db/schema/index.js';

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

/**
 * 업적, 퀘스트, 장비 필드는 응답 모양만 유지한다. 판정은 각각의 이슈에서 붙이므로 그때까지 비어 있다.
 * (`title`, `equipment`, `achievement*`, `unseen*`)
 */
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
  title: { code: string; name: string } | null;
  equipment: { head: string | null; face: string | null; hand: string | null };
  achievementEarned: number;
  achievementTotal: number;
  unseenAchievements: Array<{ code: string; name: string }>;
  unseenQuests: Array<{ id: number; name: string; rewardExp: number }>;
}
