import type {
  FeedbackStatus,
  FeedbackType,
} from '@/features/feedback/constants/feedback.ts';

export interface Feedback {
  id: number;
  projectId: number;
  type: FeedbackType;
  status: FeedbackStatus;
  content: string;
  screen: string | null;
  appVersion: string | null;
  osVersion: string | null;
  device: string | null;
  replyEmail: string | null;
  hasPhoto: boolean;
  /** 이 의견으로 만든 티켓 */
  ticketId: number | null;
  /** 만든 티켓의 번호 (WAY-12) */
  ticketKey: string | null;
  createdAt: string;
}

export interface FeedbackPage {
  items: Feedback[];
  /** 다음 쪽을 읽을 때 before 로 보낸다. 마지막 쪽이면 null */
  nextBefore: number | null;
}

export type FeedbackCounts = Record<FeedbackStatus, number>;

/** 새 의견이 있는 프로젝트와 그 수 */
export interface NewFeedbackCount {
  projectId: number;
  total: number;
}

export interface FeedbackChannel {
  enabled: boolean;
  /** 한 번도 켜지 않았으면 null */
  accessKey: string | null;
}
