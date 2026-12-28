/** 세션에 담기는 로그인 주체. 프로필은 바뀔 수 있으므로 userId 만 담고 필요하면 조회한다 */
export interface UserPrincipal {
  userId: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** AuthGuard 가 세션이나 API 키로 인증한 사용자 */
      principal?: UserPrincipal;
    }
  }
}
