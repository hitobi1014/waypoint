/**
 * 주간 퀘스트 정의.
 * code 는 DB(`user_quests.code`)와 API 계약에 쓰이므로 바꾸거나 지우지 않는다.
 */
export interface Quest {
  code: string;
  displayName: string;
  target: number;
  rewardExp: number;
}

const define = (code: string, displayName: string, target: number, rewardExp: number): Quest => ({
  code,
  displayName,
  target,
  rewardExp,
});

export const TICKET_5 = define('TICKET_5', '티켓 5개 완료', 5, 50);
export const ACTIVE_3_DAYS = define('ACTIVE_3_DAYS', '서로 다른 3일에 완료', 3, 50);
export const HIGH_2 = define('HIGH_2', 'HIGH 이상 티켓 2개 완료', 2, 60);
export const ON_TIME_3 = define('ON_TIME_3', '기한 내 3개 완료', 3, 40);
export const SUBTASK_5 = define('SUBTASK_5', '서브태스크 5개 완료', 5, 30);
export const DOCUMENT_1 = define('DOCUMENT_1', '문서 1개 작성', 1, 30);

/** 매주 나오는 퀘스트 */
export const FIXED_QUEST = TICKET_5;

/** 주마다 2개씩 도는 순환 풀. 순서를 바꾸면 지난 주의 퀘스트가 달라진다 */
export const ROTATION: readonly Quest[] = [ACTIVE_3_DAYS, HIGH_2, ON_TIME_3, SUBTASK_5, DOCUMENT_1];

export const QUESTS: readonly Quest[] = [TICKET_5, ...ROTATION];

export const findQuest = (code: string): Quest | undefined => QUESTS.find((quest) => quest.code === code);
