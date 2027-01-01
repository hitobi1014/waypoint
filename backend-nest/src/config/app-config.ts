import { z } from 'zod';

export const APP_PROFILES = ['local', 'dev', 'test', 'prod'] as const;
export type AppProfile = (typeof APP_PROFILES)[number];

/**
 * 환경변수 스키마. 값은 코드에 하드코딩하지 않고 항상 환경변수로 받는다.
 * 도메인별 설정(DB, OAuth 등)은 해당 이슈에서 이 스키마에 추가한다.
 */
/** 환경변수의 true/false 문자열 */
const booleanEnv = (defaultValue: boolean) =>
  z
    .enum(['true', 'false'])
    .default(defaultValue ? 'true' : 'false')
    .transform((value) => value === 'true');

/** 빈 문자열(`KEY=`)은 지정하지 않은 것으로 본다. 배포 환경에서 비워 둔 값이 흔하다 */
const emptyAsUndefined = (value: unknown) => (value === '' ? undefined : value);

const envSchema = z
  .object({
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
    /** PostgreSQL 연결 문자열. `sslmode` 는 넣지 말고 DB_SSL 로 지정한다 (Supabase 는 pooler 주소 사용) */
    DATABASE_URL: z
      .string()
      .regex(/^postgres(ql)?:\/\//, 'postgres:// 또는 postgresql:// 로 시작하는 연결 문자열이어야 합니다'),
    /** 인스턴스 하나당 최대 연결 수. 인스턴스 수 × 이 값이 Supabase pooler 한도를 넘지 않게 한다 */
    DB_POOL_SIZE: z.coerce.number().int().min(1).max(50).default(5),
    /** off: 암호화 없음(로컬), require: 암호화하되 인증서는 검증하지 않음, verify: 인증서까지 검증 */
    DB_SSL: z.enum(['off', 'require', 'verify']).default('require'),
    /** 쿼리 하나가 이 시간을 넘으면 DB 가 중단시킨다 */
    DB_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(100).default(30_000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

    /** OAuth 결과를 돌려보낼 프론트 주소 (끝의 '/' 는 제거한다). prod 에서는 필수 */
    FRONTEND_URL: z
      .string()
      .url()
      .transform((value) => value.replace(/\/+$/, ''))
      .optional(),
    /** GitHub OAuth 앱. 둘 다 있어야 GitHub 로그인이 켜진다. prod 에서는 필수 */
    GITHUB_CLIENT_ID: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
    GITHUB_CLIENT_SECRET: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
    /** 프록시 때문에 요청 주소로 콜백 URL 을 알 수 없을 때 지정한다. GitHub 앱에 등록한 값과 같아야 한다 */
    GITHUB_REDIRECT_URI: z.preprocess(emptyAsUndefined, z.string().url().optional()),
    /** 로그인을 허용할 GitHub 숫자 ID (쉼표로 여러 개). 비어 있으면 아무도 로그인할 수 없다. prod 에서는 필수 */
    ALLOWED_GITHUB_IDS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((id) => id.trim())
          .filter((id) => id !== ''),
      )
      .pipe(z.array(z.string().regex(/^[1-9]\d{0,15}$/, 'GitHub 숫자 ID 여야 합니다')))
      .transform((ids) => ids.map(Number)),
    /** API 키의 SHA-256 해시(16진수 64자). 비어 있으면 API 키 인증이 꺼진다. 키 원문은 넣지 않는다 */
    API_KEY_SHA256: z.preprocess(
      emptyAsUndefined,
      z
        .string()
        .regex(/^[0-9a-f]{64}$/i, 'SHA-256 해시(16진수 64자)여야 합니다')
        .optional(),
    ),
    /** 세션/CSRF 쿠키의 Secure 속성. 로컬(http)에서만 false */
    SESSION_COOKIE_SECURE: booleanEnv(true),
    /** 테스트 로그인. local/dev 프로필에서만 동작한다 (운영에서는 켜지 않는다) */
    TEST_LOGIN_ENABLED: booleanEnv(false),
    TEST_LOGIN_USERNAME: z.string().default(''),
    TEST_LOGIN_PASSWORD: z.string().default(''),

    /**
     * 의견 사진을 두는 Cloudflare R2 (S3 호환). 네 값을 모두 지정해야 켜진다.
     * 비워 두면 의견은 그대로 받고 사진만 저장하지 않는다.
     */
    R2_ENDPOINT: z.preprocess(emptyAsUndefined, z.url({ protocol: /^https?$/ }).optional()),
    R2_BUCKET: z.preprocess(emptyAsUndefined, z.string().optional()),
    R2_ACCESS_KEY_ID: z.preprocess(emptyAsUndefined, z.string().optional()),
    R2_SECRET_ACCESS_KEY: z.preprocess(emptyAsUndefined, z.string().optional()),

    /**
     * Vercel 이 의견 접수 요청에 붙이는 비밀값. 지정하면 이 값이 없는 직접 호출을 거절한다.
     * Vercel 의 같은 이름 환경변수와 값이 같아야 한다. 비우면 확인하지 않는다.
     */
    FEEDBACK_PROXY_SECRET: z.preprocess(emptyAsUndefined, z.string().min(32, '32자 이상이어야 합니다').optional()),
  })
  .superRefine((env, ctx) => {
    const missing = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });

    if (env.APP_PROFILE === 'prod') {
      if (!env.FRONTEND_URL) missing('FRONTEND_URL', 'prod 에서는 필수입니다');
      if (!env.GITHUB_CLIENT_ID) missing('GITHUB_CLIENT_ID', 'prod 에서는 필수입니다');
      if (!env.GITHUB_CLIENT_SECRET) missing('GITHUB_CLIENT_SECRET', 'prod 에서는 필수입니다');
      if (env.ALLOWED_GITHUB_IDS.length === 0) missing('ALLOWED_GITHUB_IDS', 'prod 에서는 필수입니다');
    }
    if (Boolean(env.GITHUB_CLIENT_ID) !== Boolean(env.GITHUB_CLIENT_SECRET)) {
      missing('GITHUB_CLIENT_SECRET', 'GITHUB_CLIENT_ID 와 GITHUB_CLIENT_SECRET 은 함께 지정해야 합니다');
    }
    const r2 = ['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'] as const;
    if (r2.some((key) => env[key])) {
      for (const key of r2) if (!env[key]) missing(key, 'R2 설정은 네 값을 모두 지정해야 합니다');
    }
    // 키는 한 계정의 권한으로 동작하므로 누구인지 분명해야 한다
    if (env.API_KEY_SHA256 && env.ALLOWED_GITHUB_IDS.length !== 1) {
      missing('API_KEY_SHA256', 'API 키를 쓰려면 ALLOWED_GITHUB_IDS 가 정확히 하나여야 합니다');
    }
    if (env.TEST_LOGIN_ENABLED && (env.APP_PROFILE === 'local' || env.APP_PROFILE === 'dev')) {
      if (!env.TEST_LOGIN_USERNAME) missing('TEST_LOGIN_USERNAME', '테스트 로그인을 켜려면 필요합니다');
      if (!env.TEST_LOGIN_PASSWORD) missing('TEST_LOGIN_PASSWORD', '테스트 로그인을 켜려면 필요합니다');
      if (Buffer.byteLength(env.TEST_LOGIN_PASSWORD) > 72)
        missing('TEST_LOGIN_PASSWORD', '72바이트를 넘을 수 없습니다');
    }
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

/** 테스트 로그인은 local/dev 프로필이면서 설정으로 켠 경우에만 등록한다 */
export const isTestLoginEnabled = (config: AppConfig): boolean => config.TEST_LOGIN_ENABLED && isLocalOrDev(config);

/** GitHub 로그인은 OAuth 앱 정보가 있을 때만 켜진다 */
export const isGithubLoginEnabled = (config: AppConfig): boolean =>
  Boolean(config.GITHUB_CLIENT_ID && config.GITHUB_CLIENT_SECRET);

export const FRONTEND_URL_DEFAULT = 'http://localhost:5173';

export const isLocalOrDev = (config: AppConfig): boolean =>
  config.APP_PROFILE === 'local' || config.APP_PROFILE === 'dev';

/** DI 토큰 */
export const APP_CONFIG = Symbol('APP_CONFIG');
