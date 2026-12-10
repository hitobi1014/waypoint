-- 게임화 도입 전에 완료한 티켓·서브태스크에 기본 EXP를 1회 지급한다 (기한 보너스 없음, 마일스톤 제외).
-- 티켓에는 소유자가 없으므로 첫 GitHub 계정에 준다 (GitHub 계정이 없으면 첫 계정, 계정이 없으면 아무것도 하지 않는다).
-- 테스트(H2)에서도 실행하므로 표준 SQL만 사용한다. 다시 실행해도 중복되지 않는다.
INSERT INTO exp_events (user_id, source_type, source_id, title, amount, awarded_at, backfilled)
SELECT u.id,
       CASE WHEN t.parent_ticket_id IS NULL THEN 'TICKET' ELSE 'SUBTASK' END,
       t.id,
       t.title,
       CASE
           WHEN t.parent_ticket_id IS NOT NULL THEN 5
           WHEN t.priority = 'LOW' THEN 10
           WHEN t.priority = 'MEDIUM' THEN 20
           WHEN t.priority = 'HIGH' THEN 30
           ELSE 50
       END,
       -- 완료 시각을 저장한 적이 없어 마지막 수정 시각을 쓴다. 소급분은 날짜 통계에서 제외된다
       t.updated_at,
       TRUE
FROM tickets t
         JOIN projects p ON p.id = t.project_id AND p.deleted_at IS NULL
         CROSS JOIN (SELECT id
                     FROM users
                     ORDER BY CASE WHEN provider = 'GITHUB' THEN 0 ELSE 1 END, id
                     LIMIT 1) u
WHERE t.status = 'DONE'
  AND NOT EXISTS (SELECT 1
                  FROM exp_events e
                  WHERE e.source_type IN ('TICKET', 'SUBTASK')
                    AND e.source_id = t.id);

-- 소급 직후 레벨업 알림이 뜨지 않도록 확인한 레벨을 맞춘다.
-- 레벨 L에 필요한 누적 EXP는 25(L-1)(L+2)이며, 이를 L에 대해 푼 식이다.
INSERT INTO player_profiles (user_id, mascot_name, effects_enabled, seen_level, created_at, updated_at)
SELECT e.user_id,
       '몽이',
       TRUE,
       CAST(FLOOR((SQRT(9 + SUM(e.amount) * 4 / 25.0) - 1) / 2) AS INTEGER),
       CURRENT_TIMESTAMP,
       CURRENT_TIMESTAMP
FROM exp_events e
WHERE e.backfilled = TRUE
  AND NOT EXISTS (SELECT 1 FROM player_profiles pp WHERE pp.user_id = e.user_id)
GROUP BY e.user_id;
