> **최종 업데이트: 2026-12-02** (다크 사이버 RPG + 픽셀 디자인 개편 반영)

# Waypoint 스타일 가이드

테마: **다크 전용 · 사이버 RPG 메뉴창 + 귀여운 픽셀**. 포인트 컬러는 민트, 폰트는 Neo둥근모(픽셀 한글), UI 전체가 게임 화면처럼 보이도록 테두리, 버튼, 진행률 바, 카드를 픽셀 스타일로 통일한다.

- 색, 폰트, 테두리 값의 원본은 `src/index.css`다. 컴포넌트에서는 **hex나 Tailwind 기본 색(`bg-blue-100` 등)을 직접 쓰지 않고 아래 토큰 이름만** 사용한다.
- 모든 토큰과 컴포넌트는 개발 환경의 **`/dev/styleguide`** 에서 한눈에 볼 수 있다. (`pnpm dev` 후 접속, 프로덕션 빌드에는 포함되지 않는다)

## 1. 토큰은 어떻게 연결되나

```
:root 의 CSS 변수  ->  @theme inline 이 Tailwind 색상/유틸로 노출  ->  컴포넌트는 유틸만 사용
(--px-panel)           (--color-px-panel)                           (bg-px-panel)
```

- **shadcn 이름**(`--background`, `--card`, `--muted`, `--primary` …): 기존 shadcn 컴포넌트가 읽는 이름이다. 값만 새 팔레트로 바꿔서 컴포넌트가 자동으로 따라온다.
- **`--px-*`**: 픽셀 UI 전용 토큰 (배경 단계, 테두리, 글로우, 마스코트 색).
- 다크 전용이므로 `index.html`의 `<html class="dark">`를 고정한다. 라이트 테마는 만들지 않았다.

## 2. 색상 토큰

### 배경 3단계 (순수 검정 없이 푸른빛 어두운 톤)

| 클래스 | 값 | 언제 쓰나 |
|---|---|---|
| `bg-background` (`--px-deep`) | `#0a0f1d` | 페이지 바탕, 가장 깊은 배경 |
| `bg-card` / `bg-popover` (`--px-panel`) | `#131c33` | 패널, 카드, 모달, 드롭다운 |
| `bg-muted` / `bg-px-inset` (`--px-inset`) | `#0e1528` | 패널 안쪽 (입력창, 진행률 트랙, 표 헤더, 스켈레톤) |
| `bg-accent` | `#1b2a4a` | **hover 배경 전용** (행, 메뉴 항목) |

### 글자와 테두리

| 클래스 | 값 | 언제 쓰나 |
|---|---|---|
| `text-foreground` (`--px-text`) | `#e6edf7` | 본문, 제목 (패널 위 대비 14.4:1) |
| `text-muted-foreground` (`--px-text-dim`) | `#9fb0cc` | 보조 설명, 날짜, 라벨 (대비 7.7:1) |
| `border-px-line` | `#2a3a5e` | 장식용 구분선 (패널 제목 바 아래, 점선) |
| `pixel-border-strong` (`--px-line-strong`) | `#5470a3` | 입력창, 버튼처럼 **경계가 의미 있는 곳** (3:1 이상) |

### 포인트 (민트)

| 클래스 | 값 | 언제 쓰나 |
|---|---|---|
| `bg-primary` / `text-primary` (`--px-mint`) | `#4de8c8` | 강조 버튼, 활성 표시, 패널 제목 글자 |
| `--px-mint-hi` | `#7ff5dd` | hover, 글로우 |
| `--px-mint-lo` | `#2fb89d` | 눌림(active), 강조 버튼 테두리 |
| `--px-glow` | 민트 35% | 글로우(드래그 중, 드롭 대상, 강조 패널) |

`bg-primary` 위의 글자는 `text-primary-foreground`(= deep 배경색)를 쓴다 (대비 12.5:1).

## 3. 의미 톤 (뱃지 · 상태 · 진행률)

색에 **의미**가 있는 UI는 톤 7개 중에서 고른다. 사용법은 이전과 같다.

| 접미사 | 예시 | 쓰임 |
|---|---|---|
| (없음) | `bg-tone-navy` | 뱃지 배경 (어두운 면) |
| `-ink` | `text-tone-navy-ink` | 뱃지 글자, 강조 텍스트, 링크 (배경 대비 7:1 이상) |
| `-solid` | `bg-tone-navy-solid` | 채움: 상태 점, 진행률 바, 테두리 색 |

> **이름 주의:** 톤 이름은 옛 팔레트의 색 이름을 그대로 두고 **값만 네온 톤으로 바꿨다.** 이름과 실제 색이 다르니 아래 표를 기준으로 쓴다.

| 톤 | 실제 색 | 현재 사용처 |
|---|---|---|
| `neutral` | 회청 | Ticket Backlog / Low, Project 보관됨, Milestone Planned |
| `navy` | **파랑** | Ticket Todo / Medium, Project 진행 중, Milestone In Progress, 링크 |
| `khaki` | **노랑** | Ticket In Progress, 진행률 30~70% |
| `slate` | **분홍** | Ticket Review, Project 계획 중 |
| `olive` | **라임** | Ticket Done, Project 완료, 진행률 70%+ |
| `amber` | 주황 | Ticket High, Project 보류, 진행률 30% 미만 |
| `danger` | 빨강 | Ticket Urgent, 기한 초과, 에러 |

- **상태/우선순위는 색에만 의존하지 않는다.** `PixelBadge`가 색 + 아이콘 + 라벨을 한 세트로 보여준다. (아이콘 매핑은 `components/pixel/ticketIcons.ts`)
- 새 상태가 생기면 새 색을 만들지 말고 위 표에서 의미가 가장 가까운 톤을 고른다. 상태 → 톤 매핑은 각 `constants/*Status.ts`, `ticketPriority.ts` 한 곳에서만 정의한다.
- 라벨 색(`features/label`)은 사용자가 고르는 데이터라 이 톤 체계와 별개다.

## 4. 타이포

- 폰트: **Neo둥근모** (`src/assets/fonts/neodgm.woff2`, 라이선스 `NEODGM-LICENSE.txt` = SIL OFL 1.1, 상업 사용과 웹 임베딩 가능). 셀프 호스팅, `font-display: swap`.
- 루트 폰트는 **16px 고정**이다. Tailwind 간격 단위 `1` = 4px 그리드와 일치한다.
- **글자 크기는 16px의 정수배만** 쓴다 (픽셀이 번지지 않게). 위계는 크기보다 색과 굵기로 나눈다.

| 클래스 | 크기 |
|---|---|
| `text-xs` / `text-sm` / `text-base` / `text-lg` | 16px (모두 동일) |
| `text-xl` / `text-2xl` | 32px (페이지 제목) |
| `text-3xl` / `text-4xl` | 48px |

- **긴 글**(티켓 설명, 프로젝트 설명)은 `font-prose`(시스템 고딕)를 쓴다. 근거: 픽셀 폰트는 같은 폭에 들어가는 글자 수가 약 18% 적고 영문 식별자가 벌어져 보인다. 제목, 메뉴, 버튼, 뱃지, 숫자는 Neo둥근모를 그대로 쓴다.
- 폰트에 굵은 글꼴이 없고 합성 굵기도 끄고 있으므로(`font-synthesis: none`) `font-bold`는 의도한 효과를 내지 못한다. 쓰지 않는다.

## 5. 픽셀 테두리 · 그림자

`box-shadow` 4방향(위/아래/왼쪽/오른쪽)으로 테두리를 그려서 네 모서리가 한 칸씩 비는 계단 모양이 된다.

| 유틸 | 효과 |
|---|---|
| `pixel-border` | 2px 테두리 (`--px-line` 색) |
| `pixel-border-strong` | 테두리를 `line-strong` 색으로 |
| `pixel-border-mint` | 테두리를 민트로 |
| `pixel-border-thick` | 테두리를 4px로 (선택된 항목 등) |
| `pixel-drop` | 오른쪽 아래 4px 딱딱한 드롭 섀도 |
| `pixel-glow` | 민트 글로우 |

- 색과 두께는 CSS 변수 `--pxb-color`, `--pxb-w`로 바꾼다. 예: `hover:[--pxb-color:var(--px-mint)]`, `[--pxb-color:var(--tone-danger-solid)]`.
- 테두리는 요소 **바깥으로** 그려지므로 이웃 요소와 간격을 8px 이상 둔다. `overflow` 가 있는 부모 안쪽 끝에 붙이면 잘리니 `p-2` 등 여백을 둔다.
- `--pxb-*` 변수는 상속되지 않게 등록되어 있다 (`@property`). 카드의 글로우나 드롭 섀도가 안쪽 버튼에 번지지 않는다.
- 부드러운 그림자(`shadow-md` 등)와 둥근 모서리(`rounded-*`)는 쓰지 않는다. `--radius`가 0이라 `rounded-*`는 사각이 된다. 점, 아바타도 사각이다.
- **간격과 크기는 4px 그리드**에 맞춘다 (`gap-2`, `p-4`, `h-10`, `size-6` 등).

## 6. 공용 컴포넌트

### `src/components/pixel/`

| 컴포넌트 | 용도 |
|---|---|
| `PixelPanel` | RPG 창 같은 패널. `title`(제목 바), `actions`, `tone="accent"`(4px 민트 + 글로우) |
| `PixelBar` | 칸 단위 HP바 진행률. `value`(0~100), `fillClassName`, `segments`, `label`(접근성 이름) |
| `PixelBadge` | 티켓 상태/우선순위 뱃지 (색 + 아이콘 + 라벨). `status` 또는 `priority` |
| `PixelIcon` | pixelarticons 24px 격자 아이콘. 이름 목록은 `pixelIcons.ts`. 장식이면 `label` 없이, 의미가 있으면 `label` 전달 |
| `PixelState` | 빈 화면/에러 화면 공통 틀 (마스코트 + 메시지 + 액션) |
| `Mascot` | 마스코트 "몽이"(가칭). `state`: `idle` / `working` / `done` / `empty` / `error`, `scale` 정수 배율 |

- 마스코트 스프라이트 데이터는 `mascot/sprites.ts` (16x16 문자열 격자)다. 도트를 고치려면 이 파일의 문자열만 수정한다.
- 토스트, 알림, 라벨 등 화면 문구에 이모지를 쓰지 않는다. 그림이 필요하면 아이콘을 쓴다.
- 아이콘은 `lucide-react` 대신 `PixelIcon`을 쓴다. 새 아이콘이 필요하면 `pixelIcons.ts`의 `ICONS`에 `pixelarticons/react/이름.js`를 추가한다.

### shadcn `components/ui/` (테마만 덮어씀)

`button`, `badge`, `card`, `input`, `textarea`, `select`, `dialog`, `alert-dialog`, `sheet`, `popover`, `tooltip`, `dropdown-menu`, `toast`, `checkbox`, `switch`, `toggle`, `table`, `skeleton`, `progress`는 픽셀 스타일로 바꿨다. 새 shadcn 컴포넌트를 추가하면 같은 방식으로 스킨을 입힌다.

- 버튼: `default`(강조, 민트) / `outline`(기본) / `secondary` / `ghost` / `destructive`(위험). 눌림(active) 시 2px 내려가며 드롭 섀도가 사라진다.
- 토글: 선택(`aria-pressed`)되면 민트로 채워진다. 우선순위 선택처럼 톤 색이 필요하면 해당 톤 클래스를 `aria-pressed:` 변형으로 지정해야 기본 스타일을 이긴다 (`PriorityField` 참고).

## 7. 상황별 빠른 선택

| 상황 | 쓸 것 |
|---|---|
| 카드, 패널 | `PixelPanel` (제목 바가 필요하면) 또는 `Card` |
| 상태/우선순위 뱃지 | `PixelBadge` |
| 진행률 | `PixelBar` (색은 `getProgressColor`, 구간 30% / 70%) |
| 상태 점(dot) | `size-2 bg-tone-X-solid` (사각) |
| 입력창 | `Input`, `Textarea`, `Select` (이미 `pixel-border-strong`) |
| 빈 화면, 에러 화면 | `PixelState` |
| 로딩 | `Skeleton` (계단식 깜빡임, `animate-px-pulse`) |
| 기한 초과 카드 | `[--pxb-color:var(--tone-danger-solid)]` |
| 폼 에러 문구 | `text-destructive` |
| 링크처럼 보이는 텍스트 | `text-primary` 또는 `text-tone-navy-ink` |
| 구분선 | 점선 `border-t-2 border-dashed border-px-line`, 제목 아래는 실선 `border-b-2 border-px-line` |
| 긴 글 | `font-prose` |

## 8. 모션

모든 애니메이션은 `steps()` 타이밍(계단식)으로 픽셀 느낌을 낸다. 외부 애니메이션 라이브러리는 쓰지 않는다.

| 클래스 | 용도 |
|---|---|
| `animate-px-blink` | 메뉴 `▶` 커서 깜빡임 |
| `animate-px-pulse` | 코어 맥동, 스켈레톤 |
| `animate-px-bob` | 마스코트 `idle` 둥실 |
| `animate-px-pop` | 등장 (짧게) |
| `animate-px-flash` | 칸반 카드 드롭 직후 깜빡임 |
| `animate-px-spark` | 완료 반짝임 |
| `animate-px-eye-open/closed` | 마스코트 눈 깜빡임 |

- 허용: 호버 하이라이트, 메뉴 커서, 패널 등장, 완료/드롭 이펙트, 마스코트 표정 전환.
- 금지: 효과음(다음 단계), 긴 로딩 연출, 매번 방해되는 전체 화면 애니메이션.
- `prefers-reduced-motion: reduce`이면 `index.css`의 전역 규칙이 모든 애니메이션과 전환을 사실상 끈다. 새 애니메이션도 이 규칙 안에서 동작해야 한다 (JS 타이머로 따로 돌리지 않는다).

## 9. 접근성

- 텍스트 대비는 WCAG AA 이상으로 설계했다. 새 색을 추가하면 배경(`panel`, `inset`)과의 대비를 확인한다.
- 포커스 링은 전역 `:focus-visible` 규칙으로 **2px 민트 외곽선**이 자동 적용된다. shadcn의 부드러운 ring은 `--tw-ring-shadow: 0 0 #0000 !important`로 꺼 두었다. 컴포넌트에서 `focus-visible:ring-*`을 새로 쓰지 않는다.
- 클릭 가능한 카드나 행은 `tabIndex={0}` + Enter/Space 처리를 한다 (`TicketCard`, `ProjectCard` 참고).
- 색에만 의존하지 않는다: 상태/우선순위는 아이콘 + 라벨, 진행률은 퍼센트 숫자를 함께 보여준다.
- `AppLayout`에 "본문으로 건너뛰기" 링크가 있다 (포커스될 때만 보인다).

## 10. 지켜야 할 것 / 피할 것

- `bg-blue-100`, `text-red-500`, `#4de8c8` 같은 직접 색 금지 → 토큰 사용. 사용자 데이터 색(라벨)만 예외.
- `rounded-*`, `shadow-*`, 부드러운 그라디언트, `font-bold`, 16px의 정수배가 아닌 글자 크기(`text-[13px]` 등) 금지.
- 한 화면에서 톤을 많이 섞지 않는다. 의미가 있을 때만 쓰고 나머지는 neutral/foreground로 둔다.
- 마스코트를 매 화면에 넣지 않는다. 빈 상태, 에러 상태, 대시보드 헤더에서 개성을 주고, 정보 밀도가 높은 화면(칸반, 표)은 가독성을 우선한다.
- 원본 IP(특정 게임의 캐릭터, 로고, 스프라이트)를 모방하지 않는다. 마스코트는 오리지널이다.

## 11. 색을 바꾸고 싶을 때

`src/index.css`의 `:root` 안 변수 값만 수정하면 전체에 반영된다.
새 톤을 추가하려면 `:root`에 `--tone-이름`, `--tone-이름-ink`, `--tone-이름-solid` 3개를 정의하고, `@theme inline`에 `--color-tone-이름…` 3줄을 추가한다. 새 `--px-*` 토큰도 같은 방식으로 `@theme inline`에 `--color-px-…`를 연결해야 `bg-px-…` 유틸이 생긴다.
