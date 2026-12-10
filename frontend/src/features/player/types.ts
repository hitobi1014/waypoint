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
}
