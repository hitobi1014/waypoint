## 요약
`TicketPanel`이 73줄, `TicketFormFields`가 144줄, `useTicketForm`이 81줄로 나뉘어 200줄 규칙과 컨벤션을 충족한다. 다만 **폼 검증 에러가 화면에 전혀 표시되지 않는 문제**가 남아 있고, 라벨/마일스톤의 `Mode` 타입 정리가 절반만 적용된 상태다. (`TODO` 주석이 달린 부분은 리뷰에서 제외했다: 수정 API 미구현 분기, `useTickets` mock 조회)

## 🔴 반드시 수정

1. **티켓 폼에 검증 에러 표시가 없음** — `TicketFormFields.tsx` 전체
   - `FieldError`를 사용하는 곳이 없다. `LabelFormDialog`는 `<FieldError errors={[errors.name]} />`로 표시하지만 티켓 폼은 하지 않는다.
   - 제목 비움, 프로젝트 미선택(`projectId`는 zod에서 필수), 마감일이 과거, 예상 시간 범위 초과 시 **제출 버튼을 눌러도 아무 반응이 없다**. 이제 생성이 실제 API로 연결되어 사용자에게 가장 먼저 드러나는 문제다.
   - 제안: `useFormContext`에서 `formState: { errors }`를 꺼내 제목/설명/프로젝트/마감일/예상 시간 등 필드 아래에 `<FieldError errors={[errors.xxx]} />` 추가.

2. **예상 소요시간 입력을 지우면 `NaN`으로 제출이 막힘** — `TicketFormFields.tsx` `register('estimatedHours', { valueAsNumber: true })`
   - 입력했다가 지우면 RHF가 빈 문자열을 `NaN`으로 만들고 `z.number().optional().nullable()`은 `NaN`을 통과시키지 않는다. 1번 문제와 겹쳐 에러도 안 보이고 제출도 안 된다.
   - 제안: `setValueAs: (v) => (v === '' ? null : Number(v))`로 빈 값을 `null`로 변환.

## 🟡 개선 제안

- **취소/오버레이 클릭으로 닫아도 폼이 초기화되지 않음** — `TicketPanel.tsx`
  - `form.reset()`은 제출 성공 시에만 호출된다. 값을 입력하다 취소하고 다시 열면 이전 입력이 남아 있다. `onOpenChange`에서 닫힐 때 `form.reset()`을 호출하는 방안 검토.
- **`dueDate` 검증이 수정 모드와 충돌할 수 있음** — `ticketSchema.ts`
  - "오늘 이후만 허용" 규칙 때문에 이미 마감이 지난 기존 티켓을 수정하면(마감일을 건드리지 않아도) 검증에서 막힌다. 수정 API 연동 때 함께 고려 필요.
- **`FormMode` 적용이 일부에만 됨** — `types/form.ts`를 만들었지만 `LabelFormDialog`(`type Mode`), `MilestonePanel`(`type mode`), `LabelFormFooter`/`MilestonePanelFooter`/`ProjectModal`의 `'create' | 'edit'` 리터럴은 그대로다. 같은 PR에서 일부만 바꾸면 오히려 혼재가 늘어난다. 한 번에 바꾸거나 후속 작업으로 분리 명시.
- **`useCreateTicket`의 `mutationFn` 단순화 가능**: `(data: CreateTicketRequest) => api.post<Ticket>('/tickets', data)`. `onSuccess`에서 `invalidateQueries`를 반환하므로 refetch가 끝날 때까지 `mutateAsync`가 대기하는 점도 의도인지 확인.
- **`'/tickets'` 엔드포인트 문자열 하드코딩** — 다른 도메인(label 등)의 API 훅과 같은 방식인지 확인하고, 도메인 상수로 쓰는 패턴이 있다면 맞출 것.
- **범위가 넓은 변경 혼재**: `LabelFormDialog.tsx`의 주석 삭제, `ai/*.md` 문서 변경이 티켓 작업과 한 변경에 섞여 있다. 커밋을 분리하면 좋다.

## 🟢 잘된 점

- 200줄 규칙 충족: 265줄이던 `TicketPanel`이 `TicketPanel` 73줄 / `TicketFormFields` 144줄 / `useTicketForm` 81줄로 역할별 분리됨.
- `open` 상태는 컴포넌트 `useState`에 유지하고 hook에는 `onSuccess` 콜백만 전달해 CLAUDE.md의 로컬 UI 상태 규칙을 지켰다.
- `FormProvider` + `useFormContext<TicketFormValues>()`로 제네릭을 지정해 필드명 타입 검사가 유지된다.
- 서버 상태는 TanStack Query(`useMutation` + `invalidateQueries`)와 공용 `api` 래퍼만 사용하며, `useEffect`+`fetch`는 없다.
- 생성 실패 시 error toast가 추가되어 이전 리뷰의 피드백 누락이 해소됨.
- Ticket status/priority enum은 변경이 없어 백엔드와의 동기화 이슈가 없다.
