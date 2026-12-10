import type { Equipment, ItemCode } from '@/components/pixel/mascot/items.ts';

export interface PlayerStats {
  level: number;
  totalExp: number;
  /** 현재 레벨에서 쌓인 EXP */
  expIntoLevel: number;
  /** 현재 레벨의 전체 필요 EXP (남은 양이 아님) */
  expToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  /** 서브태스크 제외 */
  completedTicketCount: number;
  mascotName: string;
  effectsEnabled: boolean;
  unseenLevelUp: { fromLevel: number; toLevel: number } | null;
  /** code 는 칭호를 준 업적, name 은 칭호 이름 */
  title: { code: string; name: string } | null;
  equipment: Equipment;
  achievementEarned: number;
  achievementTotal: number;
  /** 획득순. name 은 업적 이름 */
  unseenAchievements: { code: string; name: string }[];
  /** 달성순. id 는 달성 기록. 지난주 퀘스트도 올 수 있다 */
  unseenQuests: { id: number; name: string; rewardExp: number }[];
}

/** 전체 교체: 바꾸지 않는 값도 함께 보낸다. null 은 해제 */
export interface UpdateEquipmentRequest {
  titleCode: string | null;
  head: ItemCode | null;
  face: ItemCode | null;
  hand: ItemCode | null;
}

export interface ActivityDay {
  /** 'yyyy-MM-dd' (Asia/Seoul). Date 로 바꾸지 말고 문자열로 비교한다 */
  date: string;
  count: number;
}

export interface ExpEvent {
  id: number;
  sourceType: 'TICKET' | 'SUBTASK' | 'MILESTONE' | 'ACHIEVEMENT' | 'QUEST';
  sourceId: number;
  /** 지급 시점의 제목 */
  title: string;
  /** 항상 양수 */
  amount: number;
  awardedAt: string;
  /** 값이 있으면 '완료 취소' */
  revokedAt: string | null;
}

/** 보낸 항목만 바뀐다 */
export interface UpdatePlayerSettingsRequest {
  mascotName?: string;
  effectsEnabled?: boolean;
}
