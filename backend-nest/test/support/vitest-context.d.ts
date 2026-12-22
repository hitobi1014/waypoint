import 'vitest';

declare module 'vitest' {
  export interface ProvidedContext {
    /** DB 테스트용 PostgreSQL 컨테이너의 관리자 연결 문자열 */
    pgAdminUrl: string;
  }
}
