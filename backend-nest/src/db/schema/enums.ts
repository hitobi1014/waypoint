/**
 * DB 에 문자열(VARCHAR)로 저장되는 열거값. 순서가 의미를 갖는 것은 선언 순서를 바꾸지 않는다.
 * 값은 기존 Kotlin enum 과 같다.
 */
export const PROJECT_STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MILESTONE_STATUSES = ['PLANNED', 'IN_PROGRESS', 'DONE'] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const TICKET_STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

/** 기술스택 분류. 목록 정렬은 이 선언 순서를 따른다 (알파벳순 아님) */
export const TECH_CATEGORIES = [
  'LANGUAGE',
  'FRONTEND',
  'BACKEND',
  'DATABASE',
  'INFRA',
  'DEVOPS',
  'TOOL',
  'ETC',
] as const;
export type TechCategory = (typeof TECH_CATEGORIES)[number];

export const ACTIVITY_LOG_TYPES = ['STATUS_CHANGED', 'COMMENT', 'CREATED', 'GITHUB_COMMIT', 'GITHUB_PR'] as const;
export type ActivityLogType = (typeof ACTIVITY_LOG_TYPES)[number];

export const AUTH_PROVIDERS = ['GITHUB', 'TEST'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export const EXP_SOURCE_TYPES = ['TICKET', 'SUBTASK', 'MILESTONE', 'ACHIEVEMENT', 'QUEST'] as const;
export type ExpSourceType = (typeof EXP_SOURCE_TYPES)[number];

export const FEEDBACK_TYPES = ['BUG', 'IMPROVEMENT'] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

/** NEW: 아직 보지 않음, CHECKED: 확인함(티켓으로 만든 것 포함), ON_HOLD: 보류 */
export const FEEDBACK_STATUSES = ['NEW', 'CHECKED', 'ON_HOLD'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** 프로젝트에서 맡은 역할. 화면의 열 순서와 같다 */
export const CLOUD_ROLES = ['FE', 'BE', 'DB', 'STORAGE', 'DOMAIN', 'ETC'] as const;
export type CloudRole = (typeof CLOUD_ROLES)[number];

export const CLOUD_ENVIRONMENTS = ['PRODUCTION', 'DEVELOPMENT'] as const;
export type CloudEnvironment = (typeof CLOUD_ENVIRONMENTS)[number];

export const CURRENCIES = ['USD', 'KRW'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const BILLING_CYCLES = ['MONTHLY', 'YEARLY'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];
