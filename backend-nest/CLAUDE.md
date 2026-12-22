# CLAUDE.md — backend-nest

PMS 백엔드(NestJS)다. Kotlin 백엔드(`../backend`)에서 옮겨 오는 중이며 최종 CLAUDE.md 는 이슈 #46 에서 정리한다.
실행 방법과 공통 규약은 `README.md`, 기술 결정은 이슈 #34 코멘트를 따른다.

- `../frontend/` 는 읽거나 수정하지 않는다. API 계약이 바뀌면 응답 요약에 적는다.
- 컷오버(#46)까지 기존 API 계약(경로, 응답 래퍼, 에러 코드, 날짜 형식)을 유지한다. 기준은 `../backend` 의 코드와 테스트다.
- 스키마 원본은 `../backend/src/main/resources/db/migration/V*.sql` (Flyway). 기존 파일은 수정하지 않고 새 버전을 추가한다.
- 설정, 시크릿, DB 정보는 코드에 하드코딩하지 않고 환경변수로 받는다 (`src/config/app-config.ts`).
- 커밋과 푸시는 요청할 때만 한다.
