-- EXP 지급 이력. 레벨·연속 일수는 저장하지 않고 이 테이블에서 계산한다.
CREATE TABLE exp_events
(
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    source_type VARCHAR(20)  NOT NULL,
    -- 티켓/마일스톤을 삭제해도 이력은 남아야 하므로 FK를 걸지 않는다
    source_id   BIGINT       NOT NULL,
    title       VARCHAR(255) NOT NULL,
    amount      INTEGER      NOT NULL,
    awarded_at  TIMESTAMPTZ  NOT NULL,
    revoked_at  TIMESTAMPTZ,
    backfilled  BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_exp_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uk_exp_events_source UNIQUE (source_type, source_id),
    CONSTRAINT ck_exp_events_amount CHECK (amount > 0)
);

CREATE INDEX idx_exp_events_user_awarded ON exp_events (user_id, awarded_at);

-- 계정별 설정과 확인한 레벨. 행이 없으면 기본값으로 본다.
CREATE TABLE player_profiles
(
    user_id         BIGINT      PRIMARY KEY,
    mascot_name     VARCHAR(20) NOT NULL DEFAULT '몽이',
    effects_enabled BOOLEAN     NOT NULL DEFAULT TRUE,
    seen_level      INTEGER     NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_player_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
