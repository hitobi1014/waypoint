import type { Request } from 'express';

/**
 * 앱이 로그인 없이 의견을 보내는 요청인가 (`POST /api/feedback`).
 * 이 요청 하나만 CSRF 검사를 하지 않고 본문 제한이 크므로, 판별을 한곳에 두고 정확히 이 경로만 허용한다.
 */
export const isFeedbackIntake = (req: Pick<Request, 'method' | 'originalUrl'>): boolean =>
  req.method === 'POST' && req.originalUrl.split('?', 1)[0] === '/api/feedback';
