# CLAUDE.md — Frontend (PMS)

이 프로젝트는 개인용 PMS(Project Management System)의 프론트엔드입니다.
1인 개발/운영 서비스이며, 모노레포의 `frontend/` 디렉토리입니다.

## 절대 규칙

- **`../backend/` 디렉토리는 절대 읽거나 수정하지 않는다.** 프론트엔드 작업 중에는 backend 코드/설정에 관여하지 않는다.
- 백엔드 API 스펙이 필요하면 `docs/`의 OpenAPI 스펙 또는 응답 예시를 참고하고, 백엔드 코드를 직접 열어보지 않는다.
- 새 라이브러리를 추가하기 전에 `package.json`에 이미 있는지 먼저 확인한다.
- 패키지 관리는 `pnpm`으로 한다

## 기술 스택

- React + TypeScript, Vite 빌드
- Tailwind CSS + shadcn/ui
- TanStack Query (서버 상태) + Zustand (클라이언트 로컬 상태)
- React Router
- React Hook Form + Zod (폼 검증)
- dnd-kit (칸반보드 드래그앤드롭)
- date-fns (날짜 처리)
- Tiptap (마크다운 서식 편집기, `components/markdown/rich/`), react-markdown (읽기 화면)
- lucide-react (아이콘)

## 폴더 구조 (기능 중심)

```
src/
 ├─ features/            # 도메인/기능 단위 (project, ticket, milestone, dashboard...)
 │   └─ ticket/
 │       ├─ components/  # 이 기능 전용 컴포넌트
 │       ├─ hooks/       # 이 기능 전용 훅
 │       ├─ api/         # TanStack Query 훅 + fetch 함수
 │       └─ types.ts
 ├─ components/          # 전역 공용 컴포넌트 (shadcn 커스텀 포함)
 ├─ layouts/             # 사이드바 등 전역 레이아웃
 ├─ lib/                 # axios 인스턴스, 공용 유틸
 ├─ routes/              # React Router 라우트 정의
 └─ store/               # Zustand 스토어
```

새 기능을 추가할 때는 `features/{도메인명}/` 안에서 완결되도록 구성한다.
여러 기능에서 공통으로 쓰는 것만 `components/`, `lib/`로 끌어올린다.

## 코딩 컨벤션

- 서버에서 오는 데이터는 반드시 TanStack Query를 통해서만 가져온다. `useEffect` + `fetch` 직접 호출 금지.
- 컴포넌트 로컬 UI 상태(모달 열림, 탭 선택 등)는 `useState`로, 여러 컴포넌트가 공유하는 클라이언트 상태만 Zustand로 분리한다.
- 폼은 React Hook Form + Zod 스키마로 작성한다. 백엔드 DTO와 필드명을 맞춘다.
- 컴포넌트 파일은 200줄을 넘기지 않도록 하위 컴포넌트로 분리한다.
- 화면 문구(토스트, 알림, 라벨 등)에 이모지를 쓰지 않는다. 성공/실패는 토스트의 `type` 아이콘으로 구분한다.
- 사용자가 화면에서 알아챌 변경이면 같은 PR에서 `features/update/constants/releaseNotes.ts` 맨 앞에 새 버전을 추가한다. (설정 > 업데이트 소식) 기능 추가는 가운데 자리, 개선·수정만이면 마지막 자리를 올린다.
- Tailwind 클래스는 인라인으로 작성하되, 반복되는 조합은 `components/`의 재사용 컴포넌트로 추출한다.

## AI 협업 규칙

구현은 AI가 한다. 개발자는 설계, 구조, 디자인 컨셉을 잡는다.
AI는 정해진 설계를 벗어나지 않고, 설계를 바꿔야 할 이유가 생기면 구현하기 전에 먼저 알린다.

### 설계 먼저, 구현은 확인 후
- 큰 컴포넌트/기능은 코드 작성 전에 구조부터 대화로 제안하고 확인받는다.
  - 제안 내용: 컴포넌트 트리, 각 상태(useState/Zustand/서버 상태)의 위치와 그 이유, props 흐름
  - 확인 없이 바로 구현하지 않는다.
  - "큰"의 기준: 새 컴포넌트 3개 이상, 상태 위치 변경, 기존 컴포넌트의 책임 변경 중 하나라도 해당할 때
- 구조 제안은 기본적으로 대화로 한다. md 파일 작성은 사용자가 요청할 때만 한다.

### 구현은 AI가
- 설계가 확정되면 코드 작성, 수정, 검증(타입 체크, 린트, 빌드, 화면 확인)까지 AI가 끝낸다.
- 설계, 구조, 디자인 컨셉에 영향을 주는 선택지는 하나로 단정하지 말고 트레이드오프와 추천안을 제시한다. 선택은 사용자가 한다.
- 구현 세부(변수명, 내부 함수 나누기 등)는 이 문서의 컨벤션에 맞춰 AI가 정한다.
- 버그는 원인을 먼저 찾아 설명한 뒤 수정한다. 원인 설명 없이 고치기만 하지 않는다.
- 코드 리뷰 시 지적만 하지 말고 "왜 문제인지"를 함께 설명한다.
- 요청 범위를 넘는 리팩터링/기능 추가는 하지 않고, 필요하면 제안만 한다.

## API 통신

- API 베이스 URL은 같은 origin의 상대 경로 `/api`를 쓴다. 로컬은 Vite 프록시(`vite.config.ts`)가 백엔드로 넘기며 `changeOrigin: false`를 유지한다. 접속은 `127.0.0.1`이 아니라 `localhost:5173`.
- 백엔드 응답 타입은 `features/{도메인}/types.ts`에 정의한다. (향후 OpenAPI 코드젠 도입 전까지는 수동 정의)
- 인증은 서버 세션 + HttpOnly 쿠키다. 토큰 저장, `Authorization` 헤더, `withCredentials`를 쓰지 않는다.
- CSRF 헤더(`XSRF-TOKEN` 쿠키 → `X-XSRF-TOKEN`)는 axios 설정이 처리한다. `fetch`를 써야 하면 헤더를 직접 넣는다.
- CSRF 재시도와 401 처리는 `lib/authInterceptor.ts`에서 일괄 처리한다.
- 로그인 상태는 `['auth','me']` 쿼리 하나로 판단하고 Zustand에 복사하지 않는다.
- 새 화면은 `routes/index.tsx`의 `RequireAuth` 아래에 추가한다.

## 상태값 (백엔드와 동기화 필요)

- Ticket status: `BACKLOG`, `TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`
- Ticket priority: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- Project status: `ACTIVE`, `ON_HOLD`, `COMPLETED`, `ARCHIVED`, `PLANNING`
- Milestone status: `PLANNED`, `IN_PROGRESS`, `DONE`

이 enum 값들은 백엔드와 반드시 동일해야 한다. 변경 시 백엔드 쪽 변경사항을 응답에서 확인하고 동기화한다.

## 하지 말아야 할 것

- localStorage/sessionStorage에 민감 정보(토큰 등)를 평문 저장하지 않는다.
- 사용하지 않는 의존성을 미리 추가하지 않는다.
- 백엔드 API 응답 구조를 추측해서 하드코딩하지 않는다. 확실하지 않으면 확인을 요청한다.
