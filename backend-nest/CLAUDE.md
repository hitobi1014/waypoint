# CLAUDE.md — backend-nest

PMS 백엔드(NestJS)다. Kotlin 백엔드(`../backend`)에서 옮겨 오는 중이며 최종 CLAUDE.md 는 이슈 #46 에서 정리한다.
실행 방법과 공통 규약은 `README.md`, 기술 결정은 이슈 #34 코멘트를 따른다.

- `../frontend/` 는 읽거나 수정하지 않는다. API 계약이 바뀌면 응답 요약에 적는다.
- 컷오버(#46)까지 기존 API 계약(경로, 응답 래퍼, 에러 코드, 날짜 형식)을 유지한다. 기준은 `../backend` 의 코드와 테스트다.
- 스키마 원본은 Flyway SQL이다: 기존 V1~V15는 `../backend/src/main/resources/db/migration/`, 새 파일은 `db/migration/`. 기존 파일은 수정하지 않고 새 버전을 추가하며, Drizzle 스키마(`src/db/schema/`)도 함께 고친다 (drift 테스트가 확인).
- soft delete(`projects`, `milestones`, `documents`)는 레포지토리에서만 다루고 `src/db/active.ts` 조각으로 삭제된 행을 거른다. 규칙은 README의 "DB 규칙".
- 인증은 전역 `AuthGuard`가 기본값이다. 공개 경로는 `@Public()`으로만 연다. 세션은 DB(`sessions`), 규칙은 README의 "인증".
- 검증은 `pnpm check` (타입체크, 린트, 단위, e2e, DB 테스트). Node 24(`nvm use`), DB 테스트는 Docker가 필요하다.
- 설정, 시크릿, DB 정보는 코드에 하드코딩하지 않고 환경변수로 받는다 (`src/config/app-config.ts`).
- 커밋과 푸시는 요청할 때만 한다.
