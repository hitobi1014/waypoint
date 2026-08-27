---
description: 프론트 types.ts의 enum/DTO가 백엔드와 어긋나 있는지 점검한다
---

## 작업 순서

1. `src/features/*/types.ts`에 정의된 enum 값들을 모두 수집한다 (status, priority 등).
2. `docs/api/` 또는 최근 대화에서 확인 가능한 백엔드 enum 정의와 비교한다. 백엔드 코드에 직접 접근하지 않으므로, 정보가 없으면 사용자에게 최신 백엔드 enum 값을 물어본다.
3. 비교 결과를 아래 형식으로 정리한다:

```markdown
## 동기화 점검 결과

| 항목 | Frontend | Backend | 일치 여부 |
|---|---|---|---|
| Ticket.status | BACKLOG, TODO, ... | BACKLOG, TODO, ... | ✅ |
| Project.status | ACTIVE, ON_HOLD, COMPLETED | ACTIVE, ON_HOLD, COMPLETED, ARCHIVED | ❌ ARCHIVED 누락 |
```

4. 불일치가 있으면 `types.ts` 수정안을 제시한다 (바로 적용하지 않고 확인 후 적용).
5. DTO 필드명 케이스(camelCase ↔ snake_case) 변환이 올바르게 되고 있는지도 함께 확인한다.

인자: $ARGUMENTS (특정 도메인만 점검하고 싶을 때, 예: "ticket")
