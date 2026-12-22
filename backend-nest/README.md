# backend-nest

개인용 PMS 백엔드 (NestJS + TypeScript). 기존 Kotlin 백엔드(`../backend`)를 대체하는 작업 중이며,
진행 상황과 결정은 GitHub 이슈 `[BE전환 01~13]`(#34~#46)에 있다. 컷오버 전까지 기존 API 계약을 그대로 유지한다.

## 실행

```bash
pnpm install
cp .env.example .env          # 값 채우기 (코드에 하드코딩하지 않는다)
pnpm start:dev                # 개발 (watch)
pnpm build && pnpm start:prod # 운영 방식 실행
```

Node 24 이상, pnpm 필요. `.env` 는 자동으로 읽지 않으므로 필요하면 `node --env-file=.env dist/main.js` 처럼 넘긴다.

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `APP_PROFILE` | `prod` | `local`/`dev`/`test`/`prod`. swagger 는 `local`/`dev` 에서만 켜진다 |
| `PORT` | `8080` | 수신 포트 |
| `TRUST_PROXY` | `false` | 신뢰하는 프록시 뒤에서만 `true` 또는 홉 수 |
| `LOG_LEVEL` | `info` | pino 로그 레벨 |

잘못된 값이면 서버가 뜨기 전에 어떤 값이 문제인지 알려주며 종료한다. 새 설정은 `src/config/app-config.ts` 스키마에 추가한다.

## 테스트 / 점검

```bash
pnpm test        # 단위 (src/**/*.spec.ts)
pnpm test:e2e    # HTTP 수준 (test/**/*.e2e-spec.ts)
pnpm lint
```

Vitest 를 쓴다 (Nest 12 기본). 테스트용 시계는 `test/support/test-app.ts` 의 `MutableClock`.

## 공통 규약 (기존 서버와 같다)

- **응답**: 성공 `{ success: true, data?, timestamp }`, 실패 `{ success: false, error: { code, message, details?, fieldErrors? }, timestamp }`.
  `null` 은 JSON 에서 빠진다. 204 는 본문 없음. 래퍼를 쓰지 않는 응답은 `@RawResponse()`.
- **예외**: `BusinessException` 계열을 던진다 (`src/common/exception/`). 에러 코드는 `ErrorCode` 에 모아 둔다.
- **검증**: Zod 스키마를 `@Body({ schema })` 로 붙인다. 실패는 400 `INVALID_INPUT` + `fieldErrors`.
  - 날짜는 `strictDate` (`yyyy-MM-dd` 만, 시각/시간대가 붙으면 400)
  - PATCH 는 폼 전체 교체: 선택 필드는 `clearable(...)` 로 감싸 생략/`null` 을 모두 `null` 로 정규화
  - 길이 제한은 `utf16Length(...)` (Zod 기본 `.max()` 는 코드포인트 기준이라 이모지를 1글자로 센다)
  - 경로/쿼리의 정수는 `IntParamPipe`
- **시간**: `Clock` 을 주입받아 쓰고 `new Date()` 를 직접 부르지 않는다. 기준 시간대는 `Asia/Seoul` (`SERVICE_ZONE`, `toServiceDate`, `todayInServiceZone`).
- **헬스체크**: `/actuator/health`, `/actuator/health/liveness`, `/actuator/health/readiness` → `{ "status": "UP" }`.
  readiness 에 DB 등을 연결하려면 `HealthService.register(name, check)`.
- **로그**: pino JSON 한 줄 (`severity`, 요청별 `req.id`). 헤더/본문은 기록하지 않고, `/api/auth/` 쿼리스트링은 가린다.
- **CORS 는 열지 않는다.** 프론트는 프록시로 같은 origin 호출.
- **swagger**: `local`/`dev` 에서만 `/swagger-ui`, `/api-docs`.

## 기존(Kotlin) 서버와 알려진 차이

- 400 응답의 `fieldErrors`: Kotlin 은 필수 필드 누락/enum/날짜 오류를 `fieldErrors` 없는 단일 메시지로, `@Size` 등은 `fieldErrors` 로 내려줬다. 여기서는 모두 `fieldErrors` 로 내려준다. `status`/`error.code` 는 같다.
- 지원하지 않는 HTTP 메서드는 405 가 아니라 404 `NOT_FOUND` 로 내려간다 (Nest 의 라우팅 방식).
- 요청 JSON 본문 한도는 1MB (문서 본문 최대 10만 자 + 여유). 초과하면 413 `PAYLOAD_TOO_LARGE`.
