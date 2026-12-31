-- 티켓을 프로젝트별 번호로 부른다 (WAY-12 = projects.key + tickets.number). 주소와 FK 는 계속 id 를 쓴다.

-- 1. 프로젝트 키 (영문 대문자 3글자)
ALTER TABLE projects
    ADD COLUMN key                VARCHAR(3),
    ADD COLUMN last_ticket_number INTEGER NOT NULL DEFAULT 0;

-- 기존 프로젝트의 키. DB 마다 id 가 다를 수 있어 이름으로 찾고, 같은 이름이 여럿이면 먼저 만든 것에 준다
UPDATE projects p
SET key = matched.key
FROM (SELECT k.key, MIN(x.id) AS id
      FROM (VALUES ('WAY', '%waypoint%'),
                   ('DOD', '%도돌이표%'),
                   ('TOB', '%또바기%'),
                   ('SET', '%한세트%'),
                   ('BUD', '%가계부%')) AS k (key, pattern)
               JOIN projects x ON x.name ILIKE k.pattern AND x.deleted_at IS NULL
      GROUP BY k.key) matched
WHERE p.id = matched.id;

-- 나머지(삭제된 프로젝트 포함)는 ZAA, ZAB, ... 순서로 채운다
UPDATE projects p
SET key = 'Z' || CHR(65 + (rest.n / 26)::int) || CHR(65 + (rest.n % 26)::int)
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS n FROM projects WHERE key IS NULL) rest
WHERE p.id = rest.id;

ALTER TABLE projects
    ALTER COLUMN key SET NOT NULL,
    ADD CONSTRAINT chk_projects_key CHECK (key ~ '^[A-Z]{3}$');

-- 삭제한 프로젝트의 키는 다시 쓸 수 있다
CREATE UNIQUE INDEX uk_projects_key ON projects (key) WHERE deleted_at IS NULL;

-- 2. 티켓 번호. 기존 티켓은 서브태스크까지 프로젝트별로 id 순서대로 1번부터 매긴다
ALTER TABLE tickets
    ADD COLUMN number INTEGER NOT NULL DEFAULT 0;

UPDATE tickets t
SET number = numbered.n
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY id) AS n FROM tickets) numbered
WHERE t.id = numbered.id;

UPDATE projects p
SET last_ticket_number = last.n
FROM (SELECT project_id, MAX(number) AS n FROM tickets GROUP BY project_id) last
WHERE p.id = last.project_id;

ALTER TABLE tickets
    ADD CONSTRAINT chk_tickets_number CHECK (number > 0),
    ADD CONSTRAINT uk_tickets_project_number UNIQUE (project_id, number);

-- 3. 채번. 프로젝트의 마지막 번호를 올려서 쓰므로 티켓을 지워도 번호를 다시 쓰지 않고, 동시에 만들면 프로젝트 행 잠금으로 순서를 기다린다.
-- 앱이 아니라 트리거로 하는 이유: 배포할 때 마이그레이션이 먼저 적용되므로, 새 앱이 뜨기 전(또는 배포가 막혔을 때)의 옛 앱도 티켓을 만들 수 있어야 한다.
CREATE FUNCTION assign_ticket_number() RETURNS TRIGGER
    LANGUAGE plpgsql AS
$$
BEGIN
    UPDATE projects
    SET last_ticket_number = last_ticket_number + 1
    WHERE id = NEW.project_id
    RETURNING last_ticket_number INTO NEW.number;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_tickets_assign_number
    BEFORE INSERT
    ON tickets
    FOR EACH ROW
EXECUTE FUNCTION assign_ticket_number();
