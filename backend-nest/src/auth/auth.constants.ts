/** 세션 쿠키. 기존 서버와 같은 이름을 쓴다 */
export const SESSION_COOKIE_NAME = 'PMS_SESSION';
/** 세션 유휴 만료: 마지막 사용 후 이 시간이 지나면 만료 */
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** 사용할 때마다 쓰지 않도록, 마지막 사용 기록은 이 간격으로만 갱신한다 */
export const SESSION_TOUCH_INTERVAL_MS = 60 * 60 * 1000;

export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'x-xsrf-token';

/** GitHub OAuth 의 state 를 브라우저에 맡겨 두는 쿠키 (로그인 시도 중에만 존재) */
export const OAUTH_STATE_COOKIE_NAME = 'PMS_OAUTH_STATE';
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export const AUTH_PATH_PREFIX = '/api/auth';
export const GITHUB_CALLBACK_PATH = `${AUTH_PATH_PREFIX}/github/callback`;
