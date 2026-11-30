-- =====================================================================
--  LostMedia - Esquema inicial de base de datos
-- =====================================================================

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(30)  NOT NULL,
    display_name    VARCHAR(80)  NOT NULL,
    email           VARCHAR(160) NOT NULL,
    password_hash   VARCHAR(100) NOT NULL,
    bio             VARCHAR(500),
    avatar_filename VARCHAR(255),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_username UNIQUE (username),
    CONSTRAINT uq_users_email    UNIQUE (email)
);

CREATE TABLE found_items (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title         VARCHAR(120)  NOT NULL,
    description   VARCHAR(4000) NOT NULL,
    category      VARCHAR(40)   NOT NULL,
    status        VARCHAR(30)   NOT NULL DEFAULT 'AVAILABLE',
    location_text VARCHAR(200)  NOT NULL,
    city          VARCHAR(100)  NOT NULL,
    province      VARCHAR(100)  NOT NULL,
    found_date    DATE          NOT NULL,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_items_user       ON found_items (user_id);
CREATE INDEX idx_items_category   ON found_items (category);
CREATE INDEX idx_items_status     ON found_items (status);
CREATE INDEX idx_items_city       ON found_items (lower(city));
CREATE INDEX idx_items_province   ON found_items (lower(province));
CREATE INDEX idx_items_created_at ON found_items (created_at DESC);

CREATE TABLE item_images (
    id            BIGSERIAL PRIMARY KEY,
    item_id       BIGINT       NOT NULL REFERENCES found_items (id) ON DELETE CASCADE,
    filename      VARCHAR(255) NOT NULL,
    original_name VARCHAR(255),
    content_type  VARCHAR(120),
    size_bytes    BIGINT,
    is_primary    BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order    INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_item_images_filename UNIQUE (filename)
);

CREATE INDEX idx_item_images_item ON item_images (item_id);

CREATE TABLE conversations (
    id              BIGSERIAL PRIMARY KEY,
    item_id         BIGINT      NOT NULL REFERENCES found_items (id) ON DELETE CASCADE,
    starter_user_id BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    owner_user_id   BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_conversation UNIQUE (item_id, starter_user_id)
);

CREATE INDEX idx_conversations_starter ON conversations (starter_user_id);
CREATE INDEX idx_conversations_owner   ON conversations (owner_user_id);
CREATE INDEX idx_conversations_item    ON conversations (item_id);

CREATE TABLE messages (
    id              BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT        NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    sender_user_id  BIGINT        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    content         VARCHAR(2000) NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ
);

CREATE INDEX idx_messages_conversation ON messages (conversation_id, created_at);
CREATE INDEX idx_messages_unread       ON messages (conversation_id) WHERE read_at IS NULL;
