-- 프로젝트별 기술스택 (hard delete)
CREATE TABLE project_tech_stacks (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL,
    category VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    version VARCHAR(50),
    description VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_project_tech_stacks_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 대소문자 무시 중복 방지 (project_id 조회에도 쓰인다)
CREATE UNIQUE INDEX uk_project_tech_stacks_project_name
    ON project_tech_stacks (project_id, LOWER(name));
