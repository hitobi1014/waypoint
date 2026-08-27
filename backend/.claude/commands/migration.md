---
description: Entity 변경사항을 기준으로 Flyway 마이그레이션 파일을 생성한다
---

## 작업 순서

1. `src/main/resources/db/migration/`의 기존 파일 목록을 확인해서 가장 최근 버전 번호를 파악한다.
2. `$ARGUMENTS`로 전달된 변경 내용(또는 최근 수정한 Entity)을 확인한다.
3. 변경 대상 테이블이 soft delete 대상(`projects`, `milestones`, `tickets`)인지 확인하고, 신규 테이블이면 `deleted_at TIMESTAMP` 컬럼 포함 여부를 판단한다.
4. 파일명 규칙을 따른다: `V{다음번호}__{snake_case_설명}.sql`
5. SQL 작성 시 아래를 지킨다:
    - 컬럼 추가/삭제는 명시적으로 (ALTER TABLE)
    - nullable 여부, 기본값을 Entity 정의와 정확히 일치시킨다
    - 인덱스가 필요한 조회 패턴(예: `project_id + status`, `due_date`)이면 같이 추가한다
    - **기존 마이그레이션 파일은 절대 수정하지 않는다.** 항상 새 파일을 추가한다.
6. 생성한 마이그레이션 파일 내용을 보여주고, Entity 쪽 필드와 1:1로 대응하는지 마지막에 체크리스트로 확인시켜준다.

인자: $ARGUMENTS (변경할 Entity명 또는 변경 내용 설명)