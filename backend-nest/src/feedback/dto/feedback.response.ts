import type { FeedbackChannelRow, FeedbackRow, FeedbackStatus, FeedbackType } from '../../db/schema/index.js';

/** 앱에 돌려주는 접수 결과. 서버의 의견 번호나 처리 상태는 알려 주지 않는다 */
export interface SubmitFeedbackResponse {
  id: string;
  /** 사진을 보냈는데 저장하지 못했으면 false. 같은 id 로 다시 보내면 사진만 다시 저장한다 */
  photoSaved: boolean;
}

export interface FeedbackResponse {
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
  ticketId: number | null;
  /** 만든 티켓의 번호 (`WAY-12`) */
  ticketKey: string | null;
  createdAt: Date;
}

export interface FeedbackPageResponse {
  items: FeedbackResponse[];
  /** 다음 쪽을 읽을 때 `before` 로 넘긴다. 마지막 쪽이면 null */
  nextBefore: number | null;
}

export type FeedbackCountsResponse = Record<FeedbackStatus, number>;

/** 새 의견이 있는 프로젝트와 그 수 */
export interface NewFeedbackCountResponse {
  projectId: number;
  total: number;
}

export interface FeedbackChannelResponse {
  enabled: boolean;
  /** 한 번도 켜지 않았으면 null */
  accessKey: string | null;
}

export const toFeedbackResponse = (row: FeedbackRow, ticketKey: string | null): FeedbackResponse => ({
  id: row.id,
  projectId: row.projectId,
  type: row.type,
  status: row.status,
  content: row.content,
  screen: row.screen,
  appVersion: row.appVersion,
  osVersion: row.osVersion,
  device: row.device,
  replyEmail: row.replyEmail,
  hasPhoto: row.photoKey !== null,
  ticketId: row.ticketId,
  ticketKey,
  createdAt: row.createdAt,
});

export const toChannelResponse = (row: FeedbackChannelRow | undefined): FeedbackChannelResponse => ({
  enabled: row?.enabled ?? false,
  accessKey: row?.accessKey ?? null,
});
