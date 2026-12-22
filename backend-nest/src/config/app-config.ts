import { z } from 'zod';

export const APP_PROFILES = ['local', 'dev', 'test', 'prod'] as const;
export type AppProfile = (typeof APP_PROFILES)[number];

/**
 * 환경변수 스키마. 값은 코드에 하드코딩하지 않고 항상 환경변수로 받는다.
 * 도메인별 설정(DB, OAuth 등)은 해당 이슈에서 이 스키마에 추가한다.
 */
const envSchema = z.object({
  /** 실행 프로필. swagger 와 테스트 로그인은 local/dev 에서만 켠다. 기본값은 가장 안전한 prod */
  APP_PROFILE: z.enum(APP_PROFILES).default('prod'),
  /** 수신 포트 (Cloud Run 은 PORT 로 알려준다) */
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  /** 신뢰하는 프록시 뒤에서만 켠다. true | false | 프록시 홉 수 */
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : Number(value)))
    .pipe(z.union([z.boolean(), z.number().int().min(0)])),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type AppConfig = z.infer<typeof envSchema>;

/** 잘못된 설정은 서버가 뜨기 전에 어떤 값이 문제인지 알려주며 종료한다 */
export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(`환경변수가 올바르지 않습니다:\n${problems}`);
  }
  return result.data;
}

export const isLocalOrDev = (config: AppConfig): boolean => config.APP_PROFILE === 'local' || config.APP_PROFILE === 'dev';

/** DI 토큰 */
export const APP_CONFIG = Symbol('APP_CONFIG');
