import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Params } from 'nestjs-pino';
import type { AppConfig } from '../../config/app-config.js';

const REQUEST_ID_LENGTH = 8;
const AUTH_PATH_PREFIX = '/api/auth/';
const HEALTH_PATH_PREFIX = '/actuator/health';
const EXCLUDED_PREFIXES = ['/swagger-ui', '/api-docs', '/favicon.ico'];

/** 인증 경로의 쿼리스트링(OAuth code, state)은 기록하지 않는다 */
export function sanitizeUrl(url: string): string {
  const [path] = url.split('?', 1);
  return path.startsWith(AUTH_PATH_PREFIX) ? path : url;
}

const severity = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
} as const;

/**
 * 접근 로그와 애플리케이션 로그 설정 (pino, JSON 한 줄 로그).
 *  - 요청마다 requestId 를 붙여 같은 요청의 로그를 묶어 볼 수 있다
 *  - 헤더와 body 는 기록하지 않는다 (민감정보)
 *  - 헬스체크는 실패한 경우만 기록한다
 *  - Cloud Logging 이 심각도를 인식하도록 `severity` 필드를 쓴다
 */
export function buildLoggerParams(config: AppConfig): Params {
  const pretty = config.APP_PROFILE === 'local';

  return {
    pinoHttp: {
      level: config.LOG_LEVEL,
      genReqId: (req: IncomingMessage) =>
        (req.headers['x-request-id'] as string | undefined)?.slice(0, 64) ?? randomUUID().slice(0, REQUEST_ID_LENGTH),
      autoLogging: {
        ignore: (req: IncomingMessage) => EXCLUDED_PREFIXES.some((prefix) => (req.url ?? '').startsWith(prefix)),
      },
      customLogLevel: (req: IncomingMessage, res: ServerResponse, error?: Error) => {
        if (error || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        // 성공한 헬스체크는 주기적으로 호출되므로 남기지 않는다
        return (req.url ?? '').startsWith(HEALTH_PATH_PREFIX) ? 'silent' : 'info';
      },
      customSuccessMessage: (req: IncomingMessage, res: ServerResponse, ms: number) =>
        `${req.method} ${sanitizeUrl(req.url ?? '')} -> ${res.statusCode} (${Math.round(ms)}ms)`,
      customErrorMessage: (req: IncomingMessage, res: ServerResponse) =>
        `${req.method} ${sanitizeUrl(req.url ?? '')} -> ${res.statusCode}`,
      serializers: {
        req: (req: { id: string; method: string; url: string; remoteAddress?: string }) => ({
          id: req.id,
          method: req.method,
          url: sanitizeUrl(req.url),
          ip: req.remoteAddress,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      formatters: {
        level: (label: string) => ({ severity: severity[label as keyof typeof severity] ?? 'DEFAULT' }),
      },
      messageKey: 'message',
      transport: pretty ? { target: 'pino-pretty', options: { singleLine: true } } : undefined,
    },
  };
}
