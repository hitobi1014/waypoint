CREATE TABLE users
(
    id            BIGSERIAL PRIMARY KEY,
    provider      VARCHAR(20)  NOT NULL,
    github_id     BIGINT,
    username      VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255),
    name          VARCHAR(255),
    avatar_url    VARCHAR(500),
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_users_provider CHECK (
        (provider = 'GITHUB' AND github_id IS NOT NULL AND password_hash IS NULL) OR
        (provider = 'TEST' AND github_id IS NULL AND password_hash IS NOT NULL)
        )
);

CREATE UNIQUE INDEX uq_users_github_id ON users (github_id);
CREATE UNIQUE INDEX uq_users_test_username ON users (username) WHERE provider = 'TEST';