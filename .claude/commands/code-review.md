---
description: 현재 변경사항(staged + unstaged)을 기준으로 코드 리뷰를 수행한다
리뷰는 각 프로젝트 폴더 기준 ai/review.md에 작성한다 (없으면 파일 생성)
ex) 현재 폴더가 backend면 backend/ai/review.md
---

## 리뷰 작성 파일
- 명령 실행된 프로젝트 기준으로 ai/code-review.md에 작성, frontend는 frontend/ai/ 디렉토리, backend/ai/ 디렉토리

## 작업 순서

1. `git diff HEAD`로 전체 변경사항을 확인한다 (staged + unstaged 모두 포함).
2. 변경된 파일이 속한 영역(`frontend/` 또는 `backend/`)의 `CLAUDE.md` 컨벤션을 기준으로 리뷰한다.
3. 아래 관점으로 점검한다:

**공통**
- 컨벤션 준수 여부 (해당 영역 CLAUDE.md 기준)
- 불필요하게 넓은 범위의 변경이 섞여있지 않은지
- 하드코딩된 값 (URL, 키, 매직넘버) 존재 여부
- 에러 처리가 누락된 부분

**Backend 변경 시 추가 점검**
- Entity 변경이 있는데 Flyway 마이그레이션 파일이 누락되지 않았는지
- soft delete 대상 테이블(projects/milestones/tickets)에 `@Where` 절 규칙이 지켜졌는지
- Controller에 비즈니스 로직이 섞여 있지 않은지

**Frontend 변경 시 추가 점검**
- 서버 상태를 useEffect+fetch로 직접 다루고 있지 않은지 (TanStack Query 사용 여부)
- 백엔드 enum 값과 일치하는지 (status, priority 등)
- 컴포넌트가 너무 커지지 않았는지 (200줄 초과 시 분리 제안)

4. 리뷰 결과는 아래 형식으로 정리한다:

```markdown
## 요약
(전체적으로 어떤지 한 줄)

## 🔴 반드시 수정
(버그, 컨벤션 위반, 누락된 마이그레이션 등)

## 🟡 개선 제안
(있으면 좋지만 필수는 아닌 것)

## 🟢 잘된 점
(선택 - 명확히 좋은 부분이 있으면)
```

5. 리뷰만 하고 임의로 코드를 수정하지 않는다. 수정은 사용자 요청 시 별도로 진행한다.

인자: $ARGUMENTS (특정 파일/디렉토리만 리뷰하고 싶을 때 경로 지정)
