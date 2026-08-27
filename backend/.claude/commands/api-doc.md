---
description: 새로 추가/변경된 엔드포인트를 프론트 참고용으로 요약 정리한다
---

## 작업 순서

1. `$ARGUMENTS`로 대상 Controller를 지정하거나, 최근 변경된 Controller 파일을 `git diff`로 확인한다.
2. springdoc-openapi 어노테이션(`@Operation`, `@Parameter` 등)이 누락되어 있으면 추가를 제안한다.
3. 아래 형식으로 프론트엔드가 바로 참고할 수 있게 요약한다:

```markdown
## POST /api/tickets

**설명**: 티켓 생성

**Request Body**
\`\`\`json
{
  "projectId": "uuid",
  "title": "string",
  "status": "BACKLOG | TODO | IN_PROGRESS | REVIEW | DONE",
  "priority": "LOW | MEDIUM | HIGH | URGENT",
  "dueDate": "2026-01-01 (nullable)"
}
\`\`\`

**Response 201**
\`\`\`json
{ "id": "uuid", "title": "string", ... }
\`\`\`

**에러 케이스**
- 400: projectId가 존재하지 않을 때
```

4. enum 값은 반드시 실제 코드의 값과 정확히 일치시킨다 (추측 금지).
5. 정리한 내용을 `docs/api/` 하위에 저장할지 물어보고, 승인 시 파일로 저장한다.

인자: $ARGUMENTS (대상 Controller 이름 또는 엔드포인트 경로)