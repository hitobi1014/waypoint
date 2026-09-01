```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o| PROJECT_META : has
    PROJECTS ||--o{ MILESTONES : contains
    PROJECTS ||--o{ TICKETS : contains
    MILESTONES ||--o{ TICKETS : "linked to"
    TICKETS ||--o{ SUBTASKS : has
    TICKETS ||--o{ ACTIVITY_LOGS : has
    TICKETS ||--o{ TICKET_LABELS : has
    LABELS ||--o{ TICKET_LABELS : "applied via"

    USERS {
        UUID id PK
        VARCHAR github_id UK
        VARCHAR github_username
        VARCHAR display_nickname "표시용 닉네임, 최초 github username"
        VARCHAR email
        VARCHAR avatar_url
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    PROJECTS {
        UUID id PK
        UUID user_id FK
        VARCHAR name
        TEXT description
        ENUM status "ACTIVE, ON_HOLD, COMPLETED, ARCHIVED"
        VARCHAR repo_url
        VARCHAR repo_owner
        VARCHAR repo_name
        TIMESTAMP created_at
        TIMESTAMP updated_at
        TIMESTAMP deleted_at "soft delete"
    }

    PROJECT_META {
        UUID id PK
        UUID project_id FK "UNIQUE"
        TEXT tech_stack
        JSONB links
        TEXT ai_summary "for future AI extraction"
        TIMESTAMP updated_at
    }

    MILESTONES {
        UUID id PK
        UUID project_id FK
        VARCHAR title
        TEXT description
        DATE start_date
        DATE due_date
        ENUM status "PLANNED, IN_PROGRESS, DONE"
        TIMESTAMP created_at
        TIMESTAMP deleted_at "soft delete"
    }

    TICKETS {
        UUID id PK
        UUID project_id FK
        UUID milestone_id FK "nullable"
        VARCHAR title
        TEXT description "markdown"
        ENUM status "BACKLOG, TODO, IN_PROGRESS, REVIEW, DONE"
        ENUM priority "LOW, MEDIUM, HIGH, URGENT"
        DATE due_date
        DECIMAL estimated_hours
        VARCHAR external_ref "future GitHub issue/PR"
        INTEGER position "kanban order"
        TIMESTAMP created_at
        TIMESTAMP updated_at
        TIMESTAMP deleted_at "soft delete"
    }

    SUBTASKS {
        UUID id PK
        UUID ticket_id FK
        VARCHAR title
        BOOLEAN is_done
        INTEGER position
        TIMESTAMP created_at
    }

    LABELS {
        UUID id PK
        VARCHAR name UK
        VARCHAR color "hex"
    }

    TICKET_LABELS {
        UUID ticket_id FK
        UUID label_id FK
    }

    ACTIVITY_LOGS {
        UUID id PK
        UUID ticket_id FK
        ENUM type "STATUS_CHANGED, COMMENT, CREATED, GITHUB_COMMIT, GITHUB_PR"
        TEXT content
        TIMESTAMP created_at
    }
```
