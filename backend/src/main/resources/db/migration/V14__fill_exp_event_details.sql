-- 기존 이력의 우선순위와 기한 내 여부를 지급액에서 채운다.
-- 지금까지의 지급 규칙에서는 티켓 금액 8가지(10/20/30/50, 기한 내 12/24/36/60)가 모두 달라 정확히 구분된다.
-- 티켓을 다시 읽지 않으므로 이후에 수정·삭제된 티켓도 지급 시점의 값이 된다.
-- 테스트(H2)에서도 실행하므로 표준 SQL만 사용한다.
UPDATE exp_events
SET priority = CASE
                   WHEN amount IN (10, 12) THEN 'LOW'
                   WHEN amount IN (20, 24) THEN 'MEDIUM'
                   WHEN amount IN (30, 36) THEN 'HIGH'
                   ELSE 'URGENT'
    END
WHERE source_type = 'TICKET';

UPDATE exp_events
SET on_time = TRUE
WHERE backfilled = FALSE
  AND ((source_type = 'TICKET' AND amount IN (12, 24, 36, 60))
    OR (source_type = 'SUBTASK' AND amount = 6));
