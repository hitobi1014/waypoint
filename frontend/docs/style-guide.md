# Waypoint 스타일 가이드 (색상 · 톤)

팔레트: **A안 · 네이비 주도** (차분한 톤, 카키 포인트, 그레이 중립).
색상 값의 원본은 `src/index.css`이며, 컴포넌트에서는 **hex나 Tailwind 기본 색(`bg-blue-100` 등)을 직접 쓰지 않고 아래 토큰 이름만** 사용한다.

## 1. 기본 토큰 (shadcn 표준)

| 클래스 | 값 | 언제 쓰나 |
|---|---|---|
| `bg-background` | `#F4F5F2` | 페이지 바탕 (body에 이미 적용됨) |
| `bg-card` / `bg-popover` | `#FFFFFF` | 카드, 모달, 드롭다운, 테이블 영역 |
| `text-foreground` | `#1E2430` | 기본 본문, 제목 |
| `text-muted-foreground` | `#667085` | 보조 설명, 라벨, 날짜, 빈 상태 문구 |
| `bg-muted` / `bg-secondary` | `#ECEEE8` | 약한 배경 (진행률 바 트랙, 비활성 영역, 스켈레톤) |
| `border` / `border-border` | `#DFE1DB` | 모든 테두리 (`*`에 기본 적용되어 `border`만 써도 됨) |
| `bg-primary text-primary-foreground` | `#243452` / 흰색 | 주요 버튼(저장, 생성), 강조 CTA |
| `bg-accent` | `#E9ECE6` | **hover 배경 전용** (메뉴 항목, 행 hover). 브랜드 포인트로 쓰지 않는다 |
| `text-destructive` | 빨강 | 폼 검증 에러 문구, 삭제 버튼 |
| `ring` | 네이비 계열 | 포커스 링 (자동 적용) |

## 2. 카키 포인트

shadcn `accent`와 이름이 겹치지 않도록 별도 토큰으로 둔다.

| 클래스 | 언제 쓰나 |
|---|---|
| `bg-khaki-soft text-khaki-ink` | 강조 칩, 하이라이트 배경 |
| `bg-khaki` | 작은 포인트(점, 구분선, 활성 표시)에만 사용. 넓은 면적에 쓰지 않는다 |

## 3. 사이드바

사이드바는 어두운 네이비다. **사이드바 안에서는 반드시 `sidebar-*` 토큰만** 쓴다 (`text-foreground`를 쓰면 어두운 배경 위에 어두운 글자가 된다).

- 배경 `bg-sidebar`, 글자 `text-sidebar-foreground`, 테두리 `border-sidebar-border`
- 활성/hover 항목 `bg-sidebar-accent text-sidebar-accent-foreground`
- 포인트(활성 표시 등) `bg-sidebar-primary` (카키)

## 4. 의미 톤 (뱃지·상태·진행률)

색에 **의미**가 있는 UI(상태, 우선순위, 기한 초과 등)는 톤 7개 중에서 고른다.
톤마다 3가지 쓰임이 있다.

| 접미사 | 예시 | 쓰임 |
|---|---|---|
| (없음) | `bg-tone-navy` | 뱃지 배경 (연한 면) |
| `-ink` | `text-tone-navy-ink` | 뱃지 글자, 강조 텍스트, 링크 |
| `-solid` | `bg-tone-navy-solid` | 채움: 상태 점(dot), 진행률 바, 왼쪽 강조선 |

뱃지는 항상 짝으로 쓴다: `bg-tone-X text-tone-X-ink`.

### 톤 선택표

| 톤 | 느낌 | 현재 사용처 |
|---|---|---|
| `neutral` | 비활성 · 대기 | Ticket Backlog / Low, Project 보관됨, Milestone Planned |
| `navy` | 기본 · 정상 진행 | Ticket Todo / Medium, Project 진행 중, Milestone In Progress, 링크 |
| `khaki` | 작업 중 | Ticket In Progress, 진행률 30~70% |
| `slate` | 확인 대기 | Ticket Review, Project 계획 중 |
| `olive` | 완료 · 성공 | Ticket Done, Project 완료, Milestone Done, 진행률 70%+ |
| `amber` | 주의 | Ticket High, Project 보류, 경고 아이콘 |
| `danger` | 위험 · 지연 | Ticket Urgent, 기한 초과, 진행률 30% 미만 |

새 상태가 생기면 **새 색을 만들지 말고 위 표에서 의미가 가장 가까운 톤**을 고른다.
상태 → 톤 매핑은 각 `constants/*Status.ts`, `ticketPriority.ts` 한 곳에서만 정의한다.

## 5. 상황별 빠른 선택

| 상황 | 쓸 것 |
|---|---|
| 상태/우선순위 뱃지 | `bg-tone-X text-tone-X-ink` (constants의 `badgeClassName`) |
| 상태 점(dot) | `bg-tone-X-solid` |
| 진행률 바 | 트랙 `bg-muted`, 채움 `bg-tone-X-solid` |
| 기한 초과 카드/행 | `border-tone-danger bg-tone-danger/40`, 강조선 `border-l-tone-danger-solid` |
| 폼 에러 문구 | `text-destructive text-sm` |
| 링크처럼 보이는 텍스트 | `text-tone-navy-ink` |
| 빈 상태 아이콘 배경 | `bg-tone-navy` |
| 카드 | `bg-card border rounded-lg` |
| 주요 버튼 | shadcn `<Button>` 기본 (primary) |
| 보조 문구 | `text-muted-foreground` |

## 6. 지켜야 할 것 / 피할 것

- `bg-blue-100`, `text-red-500`, `#243452` 같은 직접 색 금지 → 토큰 사용.
- 한 화면에서 톤을 많이 섞지 않는다. 의미가 있을 때만 쓰고, 나머지는 neutral/foreground로 둔다.
- 다크 모드는 아직 미적용이다(`.dark` 블록은 shadcn 기본값 그대로). 적용할 때 `--tone-*`도 함께 정의해야 한다.
- 라벨 색(`features/label`)은 사용자가 고르는 데이터라 이 톤 체계와 별개다.

## 7. 색을 바꾸고 싶을 때

`src/index.css`의 `:root` 안 변수 값만 수정하면 전체에 반영된다.
새 톤을 추가하려면 `:root`에 `--tone-이름`, `--tone-이름-ink`, `--tone-이름-solid` 3개를 정의하고, `@theme inline`에 `--color-tone-이름…` 3줄을 추가한다.
