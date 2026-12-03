const OAUTH_ERROR_MESSAGE = {
  access_denied: 'GitHub에서 승인이 취소되었습니다.',
  not_allowed: '허용되지 않은 GitHub 계정입니다.',
  invalid_state: '로그인 요청이 만료되었습니다. 다시 시도해주세요.',
  github_error: 'GitHub 통신 또는 설정에 문제가 있습니다.',
  server_error: '서버 오류로 로그인하지 못했습니다.',
} as const;

type OAuthErrorCode = keyof typeof OAUTH_ERROR_MESSAGE;

const isOAuthErrorCode = (code: string): code is OAuthErrorCode =>
  Object.hasOwn(OAUTH_ERROR_MESSAGE, code);

/** ?error= 값은 정해진 문구로만 바꾼다. 모르는 값은 server_error 로 처리 */
export const getOAuthErrorMessage = (code: string | null) => {
  if (code === null) return null;
  return OAUTH_ERROR_MESSAGE[isOAuthErrorCode(code) ? code : 'server_error'];
};
