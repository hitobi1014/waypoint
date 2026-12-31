-- 프로젝트가 어떤 클라우드의 어느 계정을 쓰는지 기록한다. 기존 테이블은 바꾸지 않는다.
-- 비밀번호, API 키, DB 접속 주소는 저장하지 않는다.
-- price 는 billing_cycle 한 번마다 내는 금액이다. 무료면 price, currency, billing_cycle 이 모두 NULL 이다.
CREATE TABLE cloud_accounts
(
    id            BIGSERIAL PRIMARY KEY,
    platform      VARCHAR(50)  NOT NULL,
    login         VARCHAR(254) NOT NULL,
    plan          VARCHAR(50),
    slot_limit    INTEGER,
    console_url   VARCHAR(500),
    price         NUMERIC(10, 2),
    currency      VARCHAR(3),
    billing_cycle VARCHAR(20),
    renews_on     DATE,
    memo          VARCHAR(500),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_cloud_accounts_price CHECK (num_nonnulls(price, currency, billing_cycle) IN (0, 3))
);

-- 같은 플랫폼에 로그인 계정이 여러 개일 수 있지만, 같은 계정을 두 번 등록하지는 않는다
CREATE UNIQUE INDEX uk_cloud_accounts_platform_login ON cloud_accounts (LOWER(platform), LOWER(login));

-- 프로젝트가 쓰는 항목 하나. 같은 역할을 여러 개 둘 수 있다 (운영 DB, 개발 DB).
-- service 는 플랫폼 안의 서비스 이름(Google Cloud 의 Cloud Run)이고, 없으면 플랫폼 이름을 보여 준다.
CREATE TABLE cloud_usages
(
    id            BIGSERIAL PRIMARY KEY,
    project_id    BIGINT      NOT NULL,
    account_id    BIGINT      NOT NULL,
    role          VARCHAR(20) NOT NULL,
    service       VARCHAR(50),
    environment   VARCHAR(20) NOT NULL DEFAULT 'PRODUCTION',
    service_url   VARCHAR(500),
    console_url   VARCHAR(500),
    log_url       VARCHAR(500),
    price         NUMERIC(10, 2),
    currency      VARCHAR(3),
    billing_cycle VARCHAR(20),
    renews_on     DATE,
    memo          VARCHAR(500),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_cloud_usages_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_cloud_usages_account FOREIGN KEY (account_id) REFERENCES cloud_accounts (id) ON DELETE RESTRICT,
    CONSTRAINT chk_cloud_usages_price CHECK (num_nonnulls(price, currency, billing_cycle) IN (0, 3))
);

CREATE INDEX idx_cloud_usages_project_id ON cloud_usages (project_id);
CREATE INDEX idx_cloud_usages_account_id ON cloud_usages (account_id);
