/**
 * 테스트용 환경변수. 기본은 `test` 프로필이라 prod 필수 값이 없어도 된다.
 * DB 에 연결하지 않는 테스트는 형식만 맞는 주소를 쓴다.
 */
export function testEnv(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    DATABASE_URL: 'postgres://localhost:5432/unused',
    APP_PROFILE: 'test',
    LOG_LEVEL: 'silent',
    ...overrides,
  };
}
