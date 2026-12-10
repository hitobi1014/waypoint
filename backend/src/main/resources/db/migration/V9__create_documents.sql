-- 프로젝트 문서(마크다운) 테이블
CREATE TABLE documents (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL,
    milestone_id BIGINT,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    pinned_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT fk_documents_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_documents_milestone FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
);

CREATE INDEX idx_documents_project_id ON documents(project_id);
CREATE INDEX idx_documents_milestone_id ON documents(milestone_id);

-- 문서-라벨 연결 (라벨 삭제 시 연결도 함께 삭제)
CREATE TABLE document_labels (
    document_id BIGINT NOT NULL,
    label_id BIGINT NOT NULL,
    PRIMARY KEY (document_id, label_id),
    CONSTRAINT fk_document_labels_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    CONSTRAINT fk_document_labels_label FOREIGN KEY (label_id) REFERENCES labels(id) ON DELETE CASCADE
);

CREATE INDEX idx_document_labels_label_id ON document_labels(label_id);
