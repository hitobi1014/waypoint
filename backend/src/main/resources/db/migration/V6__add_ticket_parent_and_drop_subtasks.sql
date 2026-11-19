-- 서브태스크를 별도 테이블(subtasks)에서 티켓 자기참조(1 depth)로 전환한다.
-- 서브태스크는 parent_ticket_id가 있는 일반 티켓이다.

ALTER TABLE tickets ADD COLUMN parent_ticket_id BIGINT;

-- 부모 티켓 삭제 시 서브태스크도 함께 삭제 (서브태스크의 ticket_labels는 기존 FK CASCADE로 연쇄 삭제)
ALTER TABLE tickets
    ADD CONSTRAINT fk_tickets_parent_ticket
        FOREIGN KEY (parent_ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;

-- 자기 자신을 부모로 지정하는 것 방지 (깊이 1단계 제한은 CHECK로 표현할 수 없어 Service에서 검증)
ALTER TABLE tickets
    ADD CONSTRAINT chk_tickets_not_self_parent
        CHECK (parent_ticket_id IS NULL OR parent_ticket_id <> id);

CREATE INDEX idx_tickets_parent_ticket_id ON tickets(parent_ticket_id);

-- 기존 체크리스트 방식 서브태스크 폐기 (API 없음, 데이터 이관 불필요)
DROP TABLE subtasks;
