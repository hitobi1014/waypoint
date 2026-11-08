# 코드리뷰 🔴 반드시 수정 항목 처리 결과

수정 파일: `src/features/ticket/components/TicketFormFields.tsx` (144줄 → 157줄, 200줄 규칙 충족)

## 1. 검증 에러가 화면에 표시되지 않던 문제 → 수정

- `useFormContext`에서 `formState: { errors }`를 추가로 꺼냄.
- `FieldError`(`@/components/ui/field`)를 import하고, `LabelFormDialog`와 같은 방식(`<FieldError errors={[errors.xxx]} />`)으로 아래 필드 밑에 추가.

| 필드 | 표시되는 에러 (zod 스키마 기준) |
| --- | --- |
| 제목 (`title`) | 필수 / 100자 초과 |
| 설명 (`description`) | 2000자 초과 |
| 프로젝트 (`projectId`) | 프로젝트를 선택해주세요 |
| 마감일 (`dueDate`) | 오늘 이후 날짜만 선택 가능 |
| 예상 소요시간 (`estimatedHours`) | 0 미만 / 999 초과 |

- 상태·우선순위·마일스톤·라벨은 기본값이 있거나 선택 값이라 에러가 나지 않아 추가하지 않음.

## 2. 예상 소요시간을 지우면 `NaN`이 되어 제출이 막히던 문제 → 수정

- `register('estimatedHours', { valueAsNumber: true })`를 아래로 변경.
  ```ts
  register('estimatedHours', {
    // 빈 입력은 NaN 대신 null로 변환
    setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
  })
  ```
- 입력을 비우면 `null`이 되어 스키마(`optional().nullable()`)를 통과하고, 값이 있으면 숫자로 변환됨.

## 수정하지 않은 것
- 🟡 개선 제안 항목은 이번 범위에서 제외(요청이 "반드시 수정"에 한정).
- `TODO` 주석이 달린 수정(edit) 분기, `useTickets` mock 조회는 그대로.

## 검증
- `prettier` 적용, `eslint src/features/ticket` 경고/에러 없음.
- `tsc --noEmit` 출력에서 ticket 관련 오류 없음 (기존 `scroll-area.tsx`, `project/mocks`의 오류는 이번 변경과 무관).
- **브라우저에서 직접 확인은 하지 못함.** 아래를 확인 필요:
  1. 제목 비우고 생성 → 제목 아래 에러 표시
  2. 프로젝트 미선택 후 생성 → 프로젝트 아래 에러 표시
  3. 예상 소요시간 입력 후 지우고 생성 → 제출 성공 (payload에 `estimatedHours: null`)
  4. 예상 소요시간 `1000` 입력 → 에러 표시

---

# 🟡 개선 제안 처리 결과

## 사용자가 이미 수정한 항목 (확인만 함)
- 수정 실패 메시지의 보이지 않는 문자(U+FE0F) 제거 — 바이트 확인 완료
- 성공/실패 메시지를 `constants/apiMessage.ts`로 이동
- `TicketPanel` 화살표 함수 전환 (`TicketFilters` import도 default import로 맞춤)
- `handleSubmit` 중복 타입 명시 제거

## 이번에 수정한 항목
| 항목 | 변경 |
| --- | --- |
| 닫을 때 폼 초기화 | `TicketPanel.tsx`에 `handleOpenChange` 추가: 닫히면 `form.reset()`. Sheet `onOpenChange`와 취소 버튼이 이를 사용 |
| `mutationFn` 단순화 | `useTickets.ts`: `(data) => api.post<Ticket>('/tickets', data)` |
| `FormMode` 일괄 적용 | `LabelFormDialog`, `LabelFormFooter`, `MilestonePanel`, `MilestonePanelFooter`, `ProjectModal`의 `Mode`/리터럴 타입을 `@/types/form.ts`의 `FormMode`로 교체 (타입만 교체, 동작 변경 없음) |

## 변경하지 않은 항목
- **`dueDate` 검증(수정 모드 충돌):** 사용자 결정에 따라 수정 API 연동 때 처리.
- **`'/tickets'` 하드코딩:** label(`/labels`), project(`/projects`), milestone(`/milestones`)도 모두 훅 안에 문자열로 직접 사용하므로 기존 패턴과 동일 → 변경 불필요.
- **`invalidateQueries` 반환(refetch 대기):** 생성 후 목록이 갱신된 뒤 Sheet가 닫히는 동작이라 유지.
- **커밋 분리(LabelFormDialog 주석 삭제, ai 문서):** 코드가 아닌 커밋 작업이라 해당 없음.

## 검증
- `prettier` 적용, `eslint src/features` 에러 없음, `tsc --noEmit`에서 기존 무관 오류(`scroll-area`, `project/mocks`)를 제외하면 새 오류 없음.
- 브라우저 확인은 하지 못함: 값 입력 후 취소 → 다시 열면 빈 폼, 생성 성공 후에도 정상 닫힘/초기화.
