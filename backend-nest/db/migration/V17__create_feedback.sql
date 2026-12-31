-- 앱 사용자가 보낸 의견(버그, 개선 제안)을 프로젝트별로 모은다. 기존 테이블은 바꾸지 않는다.
-- 접수 키는 앱에 들어가 누구나 꺼내 볼 수 있는 식별자다. 의견을 넣는 일만 할 수 있고, 화면에 다시 보여 줘야 해서 원문으로 둔다.
CREATE TABLE feedback_channels
(
    id         BIGSERIAL PRIMARY KEY,
    project_id BIGINT      NOT NULL,
    access_key VARCHAR(64) NOT NULL,
    enabled    BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_feedback_channels_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT uk_feedback_channels_project UNIQUE (project_id),
    CONSTRAINT uk_feedback_channels_access_key UNIQUE (access_key)
);

-- client_id 는 앱이 만든 UUID 다. 전송이 끊겨 다시 보내도 한 건만 남는다.
-- photo_key 는 R2 객체 경로, sender_hash 는 보낸 곳(IP)의 날짜별 HMAC 이다 (IP 원문은 저장하지 않는다).
CREATE TABLE feedbacks
(
    id          BIGSERIAL PRIMARY KEY,
    project_id  BIGINT      NOT NULL,
    client_id   UUID        NOT NULL,
    type        VARCHAR(20) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'NEW',
    content     TEXT        NOT NULL,
    screen      VARCHAR(100),
    app_version VARCHAR(100),
    os_version  VARCHAR(100),
    device      VARCHAR(100),
    reply_email VARCHAR(254),
    photo_key   VARCHAR(255),
    sender_hash VARCHAR(64) NOT NULL,
    ticket_id   BIGINT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_feedbacks_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_feedbacks_ticket FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE SET NULL,
    CONSTRAINT uk_feedbacks_project_client UNIQUE (project_id, client_id)
);

CREATE INDEX idx_feedbacks_project_id ON feedbacks (project_id, id DESC);
CREATE INDEX idx_feedbacks_created_at ON feedbacks (created_at);
CREATE INDEX idx_feedbacks_sender ON feedbacks (sender_hash, created_at);
CREATE INDEX idx_feedbacks_ticket_id ON feedbacks (ticket_id);
