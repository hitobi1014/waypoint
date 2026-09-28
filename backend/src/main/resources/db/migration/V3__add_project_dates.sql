-- Add start_date and due_date columns to projects table
ALTER TABLE projects
    ADD COLUMN start_date DATE,
    ADD COLUMN due_date   DATE;

-- 마감일 기준 조회 최적화
CREATE INDEX idx_projects_due_date ON projects (due_date) WHERE deleted_at IS NULL;