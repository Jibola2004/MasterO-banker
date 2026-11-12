# Database Design

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to
    USERS ||--o{ USER_SUBJECTS : assigned_to
    SUBJECTS ||--o{ USER_SUBJECTS : has
    SUBJECTS ||--o{ TOPICS : contains
    TOPICS ||--o{ SUB_TOPICS : contains
    QUESTIONS ||--o{ AUDIT_LOGS : tracks
    USERS ||--o{ AUDIT_LOGS : triggered_by
    QUESTIONS ||--o| QUESTIONS : previous_version

    SUBJECTS {
        uuid id PK
        string name
    }
    TOPICS {
        uuid id PK
        uuid subject_id FK
        string name
    }
    SUB_TOPICS {
        uuid id PK
        uuid topic_id FK
        string name
    }
    QUESTIONS {
        uuid id PK
        uuid parent_id FK "For versioning (points to original)"
        uuid subject_id FK
        uuid topic_id FK
        uuid sub_topic_id FK
        uuid author_id FK
        string type "mcq, true_false, etc."
        string status "draft, pending, approved, rejected"
        boolean is_flagged
        boolean is_archived
        jsonb qti_metadata "QTI-ready question payload"
        timestamp created_at
        timestamp updated_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid question_id FK
        uuid actor_id FK
        string action "created, submitted, approved, flagged, edited"
        string notes
        timestamp created_at
    }