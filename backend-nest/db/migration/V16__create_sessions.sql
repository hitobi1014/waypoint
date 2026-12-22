-- 로그인 세션. 서버 메모리 대신 DB 에 두어 재시작, 콜드스타트, 인스턴스 증감에도 로그인이 유지된다.
-- 세션 ID 원문은 저장하지 않고 SHA-256 해시(hex)만 저장한다 (DB 가 유출돼도 쿠키를 만들 수 없다).
CREATE TABLE sessions
(
    id_hash          VARCHAR(64) PRIMARY KEY,
    user_id          BIGINT      NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ NOT NULL,
    expires_at       TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user_id ON sessions (user_id);
CREATE INDEX idx_sessions_expires_at ON sessions (expires_at);
