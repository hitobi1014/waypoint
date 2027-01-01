import type { Request } from 'express';
import { BusinessException } from '../exception/business.exception.js';
import { ErrorCode } from '../exception/error-code.js';
import { safeEqual } from './safe-equal.js';

/**
 * 앱이 로그인 없이 의견을 보내는 요청인가 (`POST /api/feedback`).
 * 이 요청 하나만 CSRF 검사를 하지 않고 본문 제한이 크므로, 판별을 한곳에 두고 정확히 이 경로만 허용한다.
 */
export const isFeedbackIntake = (req: Pick<Request, 'method' | 'originalUrl'>): boolean =>
  req.method === 'POST' && req.originalUrl.split('?', 1)[0] === '/api/feedback';

/** Vercel 이 의견 접수 요청에 붙이는 비밀 헤더 (`frontend/vercel.json`). 프록시를 거치지 않은 직접 호출을 가려낸다 */
export const FEEDBACK_PROXY_HEADER = 'x-feedback-proxy-secret';

/** 비밀값을 정하지 않았으면(로컬, 스테이징) 확인하지 않는다 */
export function assertFeedbackProxy(req: Pick<Request, 'headers'>, secret: string | undefined): void {
  if (secret === undefined) return;
  const header = req.headers[FEEDBACK_PROXY_HEADER];
  if (typeof header !== 'string' || !safeEqual(header, secret)) {
    throw new BusinessException(ErrorCode.FEEDBACK_NOT_ACCEPTED);
  }
}
