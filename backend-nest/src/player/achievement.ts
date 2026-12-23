/**
 * 업적, 아이템 정의. 상수 이름(code)은 DB(`user_achievements.code`)와 API 계약에 쓰이므로 바꾸거나 지우지 않는다.
 * 선언 순서가 도감의 순서다.
 */

/** 업적이 세는 대상 */
export type AchievementMetric =
  'TICKET' | 'STREAK' | 'MILESTONE' | 'ON_TIME' | 'URGENT' | 'PROJECT' | 'DOCUMENT' | 'WEEKEND' | 'NIGHT';

export const ITEM_SLOTS = ['HEAD', 'FACE', 'HAND'] as const;
export type ItemSlot = (typeof ITEM_SLOTS)[number];

/** 착용 아이템. 이름과 순서는 API 계약의 일부이므로 바꾸지 않는다 */
export const ITEM_CODES = ['RIBBON', 'HEADPHONE', 'WIZARD_HAT', 'GLASSES', 'SWORD', 'STAFF'] as const;
export type ItemCode = (typeof ITEM_CODES)[number];

export const ITEMS: Record<ItemCode, { slot: ItemSlot; displayName: string }> = {
  RIBBON: { slot: 'HEAD', displayName: '리본' },
  HEADPHONE: { slot: 'HEAD', displayName: '헤드폰' },
  WIZARD_HAT: { slot: 'HEAD', displayName: '마법사 모자' },
  GLASSES: { slot: 'FACE', displayName: '안경' },
  SWORD: { slot: 'HAND', displayName: '검' },
  STAFF: { slot: 'HAND', displayName: '지팡이' },
};

/** 업적 보상. 그대로 응답에 직렬화한다 */
export type Reward =
  | { type: 'TITLE'; name: string }
  | { type: 'ITEM'; itemCode: ItemCode; name: string }
  | { type: 'EXP'; amount: number };

const title = (name: string): Reward => ({ type: 'TITLE', name });
const item = (itemCode: ItemCode): Reward => ({ type: 'ITEM', itemCode, name: ITEMS[itemCode].displayName });
const exp = (amount: number): Reward => ({ type: 'EXP', amount });

export interface Achievement {
  code: string;
  displayName: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  reward: Reward;
  hidden: boolean;
}

const define = (
  code: string,
  displayName: string,
  description: string,
  metric: AchievementMetric,
  target: number,
  reward: Reward,
  hidden = false,
): Achievement => ({ code, displayName, description, metric, target, reward, hidden });

export const ACHIEVEMENTS: readonly Achievement[] = [
  define('FIRST_STEP', '첫 발걸음', '티켓 1개 완료', 'TICKET', 1, title('초보 모험가')),
  define('WORKER', '일꾼', '티켓 10개 완료', 'TICKET', 10, exp(50)),
  define('VETERAN', '숙련 모험가', '티켓 50개 완료', 'TICKET', 50, title('숙련 모험가')),
  define('HUNDRED', '백전노장', '티켓 100개 완료', 'TICKET', 100, item('GLASSES')),
  define('STREAK_5', '불씨', '5일 연속 완료', 'STREAK', 5, title('꾸준한 모험가')),
  define('STREAK_14', '타오르는 불', '14일 연속 완료', 'STREAK', 14, exp(150)),
  define('STREAK_30', '꺼지지 않는 불', '30일 연속 완료', 'STREAK', 30, item('HEADPHONE')),
  define('MILESTONE_1', '첫 클리어', '마일스톤 1개 클리어', 'MILESTONE', 1, exp(100)),
  define('MILESTONE_5', '원정대장', '마일스톤 5개 클리어', 'MILESTONE', 5, item('STAFF')),
  define('ON_TIME_20', '마감 지킴이', '기한 내 20개 완료', 'ON_TIME', 20, item('RIBBON')),
  define('URGENT_10', '해결사', 'URGENT 티켓 10개 완료', 'URGENT', 10, item('SWORD')),
  define('PROJECT_1', '첫 완주', '프로젝트 1개 완료', 'PROJECT', 1, exp(100)),
  define('PROJECT_3', '프로젝트 마스터', '프로젝트 3개 완료', 'PROJECT', 3, title('완주자')),
  define('DOCUMENT_10', '기록자', '문서 10개 작성', 'DOCUMENT', 10, item('WIZARD_HAT')),
  define('WEEKEND_10', '주말의 용사', '주말에 10개 완료', 'WEEKEND', 10, title('주말의 용사'), true),
  define('NIGHT_OWL', '올빼미', '0시~5시에 완료', 'NIGHT', 1, title('올빼미'), true),
];

export const findAchievement = (code: string): Achievement | undefined => ACHIEVEMENTS.find((a) => a.code === code);
