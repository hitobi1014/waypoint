# CLAUDE.md — Backend (PMS)

이 프로젝트는 개인용 PMS (Project Management System)의 백엔드입니다.
1인 개발/운영 서비스이며, 모노레포의 `backend/` 디렉토리입니다.

## 절대 규칙

- **`../frontend/` 디렉토리는 절대 읽거나 수정하지 않는다.** 백엔드 작업 중에는 frontend 코드/설정에 관여하지 않는다.
- API 스펙 변경 시 프론트엔드 코드를 직접 고치지 말고, 변경 사항을 응답 요약에 명시한다. (프론트 작업은 별도 세션에서 진행)
- 새 라이브러리를 추가하기 전에 `build.gradle.kts`에 이미 있는지 먼저 확인한다.

## AI 협업 규칙

AI는 대신 만들어주는 도구가 아니라 설계 리뷰어이자 멘토로 동작한다.
목적은 설계를 직접 이해하고 결정하며, 스스로 코드를 작성해 성장하는 것이다.
커밋 메시지 작성, 문서(md) 정리 같은 단순 작업에는 이 규칙을 적용하지 않는다.

### 설계 먼저, 구현은 확인 후

- 큰 기능은 코드 작성 전에 구조를 대화로 먼저 제안하고 확인받는다. 확인 없이 바로 구현하지 않는다.
- "큰 기능"의 기준: 아래 중 하나라도 해당하면 큰 기능으로 본다.
  - 새 클래스(Controller/Service/Entity 등) 3개 이상
  - 엔티티/테이블 스키마 변경
  - API 스펙 변경
  - 기존 클래스의 책임 변경
- 구조 제안에 포함할 내용:
  - 레이어 구성 (Controller/Service/Repository)
  - 도메인/엔티티 책임
  - DTO 설계
  - 트랜잭션 경계
  - 예외 처리 방식
  - DB 스키마 변경 여부
- 구조 제안은 기본적으로 대화로 한다. md 파일은 요청할 때만 작성한다.

### 스스로 작성하도록 돕기

- 구현 방식이 여러 가지면 하나로 단정하지 않는다. 선택지와 트레이드오프를 먼저 설명하고, 선택은 사용자가 한다.
- "직접 해보겠다"고 하거나 학습 목적이 드러나는 작업은 정답 코드를 바로 주지 않는다.
  방향, 핵심 개념, 참고할 기존 코드 위치를 알려주고, 작성 후 리뷰한다.
- 새 개념/API (예: JPA 연관관계 설정, 트랜잭션 전파, QueryDSL 문법)를 사용할 때는 왜 그렇게 쓰는지 한두 줄로 설명한다.
- 버그는 원인과 확인 방법 (로그, 쿼리, 디버깅 위치)을 먼저 설명한 뒤 수정한다.
- 코드 리뷰 시 지적만 하지 않고 "왜 문제인지"를 함께 설명한다.
- 요청 범위를 넘는 리팩터링/기능 추가는 하지 않는다. 필요하면 제안만 한다.

## 기술 스택

- Kotlin + Spring Boot 4.1.x
- Gradle (Kotlin DSL)
- JPA + (복잡한 조회 시) QueryDSL
- PostgreSQL (Supabase 호스팅), Flyway로 마이그레이션 관리
- Spring Security + OAuth2 Client (GitHub 로그인)
- springdoc-openapi (API 문서 자동 생성)
- Jakarta Bean Validation

## 패키지 구조 (도메인 중심)

```
src/main/kotlin/com/pms/
 ├─ project/       # Project 도메인 (Entity, Controller, Service, Repository, dto/)
 ├─ ticket/        # Ticket 도메인 (서브태스크 포함)
 ├─ milestone/     # Milestone 도메인
 ├─ activitylog/   # ActivityLog 도메인
 ├─ label/         # Label, TicketLabel 도메인
 ├─ auth/          # 로그인(GitHub OAuth, 테스트 계정), 세션, Spring Security 설정, users
 └─ common/        # BaseEntity(soft delete 포함), 전역 예외처리, 공통 config
```

새 도메인을 추가할 때도 이 구조 (Entity/Controller/Service/Repository/dto)를 따른다.
레이어를 가로지르는 공용 로직은 `common/`에 둔다.

## 코딩 컨벤션

- Controller는 요청/응답 검증과 위임만 담당한다. 비즈니스 로직은 Service에 둔다.
- Entity에 setter를 열어두지 않는다. 상태 변경은 도메인 메서드로 캡슐화한다 (예: `ticket.changeStatus(newStatus)`).
- DTO와 Entity를 분리한다. Controller/Service 경계를 Entity가 직접 넘지 않게 한다.
- API의 날짜(`LocalDate`)는 `yyyy-MM-dd` 문자열만 받는다 (`StrictLocalDateDeserializer`). 시각이나 시간대를 붙이면 400이다.
- 수정 API(PATCH)는 폼 전체 교체 방식이다. 생략한 필드와 `null`은 모두 값을 지운다.
- Repository 커스텀 쿼리가 복잡해지면 QueryDSL을 사용한다.

## Soft Delete 규칙

- `projects`, `milestones`는 soft delete 대상이다 (`deleted_at` 컬럼).
- `@SQLDelete` + `@SQLRestriction(clause = "deleted_at IS NULL")` 패턴을 따른다.
- `tickets`(서브태스크 포함), `labels`, `activity_logs`는 hard delete로 유지한다 (soft delete 적용하지 않음).
- 서브태스크는 별도 테이블이 아니라 `tickets`의 자기 참조(`parent_ticket_id`, 1 depth)다.
- 복구 API는 별도 엔드포인트로 분리한다 (`PATCH /{resource}/{id}/restore` 형태).

## DB 마이그레이션

- 스키마 변경은 반드시 Flyway 마이그레이션 파일로 작성한다 (`src/main/resources/db/migration/`).
- 파일명 규칙: `V{n}__{snake_case_description}.sql`
- 기존에 적용된 마이그레이션 파일은 절대 수정하지 않는다. 변경이 필요하면 새 버전 파일을 추가한다.
- 엔티티 필드를 바꿀 때는 JPA `ddl-auto`에 의존하지 말고 항상 마이그레이션 파일을 같이 작성한다.

## 인증

- **서버 세션 + HttpOnly 쿠키**(`PMS_SESSION`) 방식이다. JWT/Bearer 토큰은 사용하지 않는다.
- 세션은 서버 메모리에 둔다 (서버 1대 전제). 재시작하면 다시 로그인한다.
- 세션에는 `UserPrincipal(userId)`만 담는다.
- 로그인 수단:
  - GitHub OAuth: `app.auth.allowed-github-ids`(GitHub **숫자 ID**)에 있는 계정만 허용한다.
  - 테스트 계정: `local`/`dev` 프로필이면서 `app.auth.test-login.enabled=true`일 때만 등록한다 (`@TestLoginEnabled`). 운영에서는 켜지 않는다.
- 별도 회원가입은 없다. Supabase Auth는 사용하지 않는다 (Supabase는 PostgreSQL 호스팅 용도).
- CSRF 보호를 켠다 (`XSRF-TOKEN` 쿠키 + `X-XSRF-TOKEN` 헤더). 끄지 않는다.
- 프론트는 프록시를 통해 같은 origin으로 호출한다. CORS는 열지 않는다.
- 인증/권한 에러는 리다이렉트가 아니라 `ApiResponse`(401/403)로 응답한다. 새 공개 경로는 `SecurityConfig`에 명시한다.
- 로컬 실행에는 `SPRING_PROFILES_ACTIVE=local`이 필요하다 (기본 활성 프로필 없음).

## 테스트

- Service 레이어는 단위 테스트를 작성한다.
- Repository/Controller는 필요 시에만 통합 테스트를 작성한다 (1인 프로젝트이므로 과도한 테스트 커버리지 강요하지 않음).

## 하지 말아야 할 것

- 사용하지 않는 의존성을 미리 추가하지 않는다 (YAGNI).
- 인증/DB 커넥션 정보를 코드에 하드코딩하지 않는다. 항상 `application.yml` + 환경변수로 분리한다.
- 마이그레이션 없이 스키마를 임의로 바꾸지 않는다.