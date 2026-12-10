-- 업적 판정에 필요한 "지급 시점의 우선순위, 기한 내 여부"를 이력에 남긴다.
ALTER TABLE exp_events
    ADD COLUMN priority VARCHAR(20),
    ADD COLUMN on_time  BOOLEAN NOT NULL DEFAULT FALSE;

-- 업적 정의는 코드에 두고 획득 기록만 저장한다. 조건이 깨져도 지우지 않는다.
CREATE TABLE user_achievements
(
    id        BIGSERIAL PRIMARY KEY,
    user_id   BIGINT      NOT NULL,
    code      VARCHAR(30) NOT NULL,
    earned_at TIMESTAMPTZ NOT NULL,
    seen_at   TIMESTAMPTZ,
    CONSTRAINT fk_user_achievements_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uk_user_achievements_code UNIQUE (user_id, code)
);

ALTER TABLE player_profiles
    ADD COLUMN title_code             VARCHAR(30),
    ADD COLUMN head_item              VARCHAR(20),
    ADD COLUMN face_item              VARCHAR(20),
    ADD COLUMN hand_item              VARCHAR(20),
    -- NULL이면 아직 첫 업적 판정 전
    ADD COLUMN achievements_judged_at TIMESTAMPTZ;
