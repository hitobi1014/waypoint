-- 프로젝트 상세 조회 성능 최적화를 위한 인덱스 추가

-- 티켓 상태별 조회 최적화
CREATE INDEX IF NOT EXISTS idx_tickets_project_status
    ON tickets (project_id, status);

-- 마일스톤별 티켓 조회 최적화
CREATE INDEX IF NOT EXISTS idx_tickets_milestone
    ON tickets (milestone_id)
    WHERE milestone_id IS NOT NULL;

-- 최근 티켓 조회 최적화 (수정일 기준)
CREATE INDEX IF NOT EXISTS idx_tickets_updated_at
    ON tickets (project_id, updated_at DESC)
    WHERE status <> 'DONE';