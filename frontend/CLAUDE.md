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
- Tailwind 클래스는 인라인으로 작성하되, 반복되는 조합은 `components/`의 재사용 컴포넌트로 추출한다.

## API 통신

- API 베이스 URL은 환경변수(`VITE_API_BASE_URL`)로 관리한다.
- 백엔드 응답 타입은 `features/{도메인}/types.ts`에 정의한다. (향후 OpenAPI 코드젠 도입 전까지는 수동 정의)
- 인증 토큰은 `lib/`의 axios 인터셉터에서 일괄 처리한다.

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
