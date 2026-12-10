-- 주간 퀘스트 달성 기록. 퀘스트 정의와 주별 선정은 코드에서 계산한다.
CREATE TABLE user_quests
(
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT      NOT NULL,
    -- 월요일 (Asia/Seoul)
    week_start   DATE        NOT NULL,
    code         VARCHAR(30) NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL,
    seen_at      TIMESTAMPTZ,
    CONSTRAINT fk_user_quests_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uk_user_quests_week_code UNIQUE (user_id, week_start, code)
);

-- 기능을 출시한 시각. 퀘스트는 이 시각이 속한 주부터 지급한다.
CREATE TABLE feature_launches
(
    feature     VARCHAR(30) PRIMARY KEY,
    launched_at TIMESTAMPTZ NOT NULL
);

INSERT INTO feature_launches (feature, launched_at)
VALUES ('WEEKLY_QUEST', NOW());
