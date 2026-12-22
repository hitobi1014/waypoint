import { parseCookie } from 'cookie';
import type { CookieOptions, Request, Response } from 'express';

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  return header ? parseCookie(header)[name] : undefined;
}

export function setCookie(res: Response, name: string, value: string, options: CookieOptions): void {
  res.cookie(name, value, { path: '/', sameSite: 'lax', ...options });
}

export function clearCookie(res: Response, name: string, options: CookieOptions = {}): void {
  // 지울 때는 만들 때와 같은 path 를 써야 브라우저가 같은 쿠키로 인식한다
  res.clearCookie(name, { path: '/', sameSite: 'lax', ...options });
}
