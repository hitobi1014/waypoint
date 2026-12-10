export type QuestCode =
  | 'TICKET_5'
  | 'ACTIVE_3_DAYS'
  | 'HIGH_2'
  | 'ON_TIME_3'
  | 'SUBTASK_5'
  | 'DOCUMENT_1';

export interface Quest {
  code: QuestCode;
  name: string;
  rewardExp: number;
  progress: { current: number; target: number };
  completedAt: string | null;
}

export interface WeeklyQuests {
  /** 'yyyy-MM-dd' 월요일 (Asia/Seoul). new Date() 로 파싱하지 않는다 */
  weekStart: string;
  /** 'yyyy-MM-dd' 일요일 */
  weekEnd: string;
  quests: Quest[];
}

export interface WeekRecord {
  weekStart: string;
  weekEnd: string;
  /** 서브태스크 제외 */
  completedTicketCount: number;
  earnedExp: number;
  activeDays: number;
  completedQuestCount: number;
}
