/** 프론트의 `/login?error=` 로 전달하는 값. 이 목록 밖의 문자열은 리다이렉트 주소에 넣지 않는다 */
export const OAuthErrorCode = {
  ACCESS_DENIED: 'access_denied',
  NOT_ALLOWED: 'not_allowed',
  INVALID_STATE: 'invalid_state',
  GITHUB_ERROR: 'github_error',
  SERVER_ERROR: 'server_error',
} as const;
export type OAuthErrorCode = (typeof OAuthErrorCode)[keyof typeof OAuthErrorCode];

/** GitHub 가 콜백에 `error=` 로 보내는 값을 프론트용 코드로 바꾼다 */
export function fromGithubError(error: string | undefined): OAuthErrorCode {
  return error === 'access_denied' ? OAuthErrorCode.ACCESS_DENIED : OAuthErrorCode.GITHUB_ERROR;
}

/** 로그인 흐름에서 의도적으로 중단할 때 던진다. 콜백 컨트롤러가 프론트로 보낼 코드를 담고 있다 */
export class OAuthFailure extends Error {
  constructor(
    readonly code: OAuthErrorCode,
    message?: string,
    options?: ErrorOptions,
  ) {
    super(message ?? code, options);
    this.name = 'OAuthFailure';
  }
}
