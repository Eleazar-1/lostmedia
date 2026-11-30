-- =====================================================================
--  Objetos perdidos y avisos de coincidencias
-- =====================================================================

-- Una publicación puede ser de un objeto ENCONTRADO (FOUND) o PERDIDO (LOST).
-- Las publicaciones existentes son todas de objetos encontrados.
ALTER TABLE found_items
    ADD COLUMN item_type VARCHAR(10) NOT NULL DEFAULT 'FOUND';

CREATE INDEX idx_items_type ON found_items (item_type);

-- Avisos para el usuario: p. ej. "alguien ha encontrado algo que puede ser tuyo".
--   item_id         -> la publicación nueva que ha provocado el aviso
--   related_item_id -> la publicación del usuario con la que coincide
CREATE TABLE notifications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type            VARCHAR(30) NOT NULL,
    item_id         BIGINT      NOT NULL REFERENCES found_items (id) ON DELETE CASCADE,
    related_item_id BIGINT      REFERENCES found_items (id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ,
    CONSTRAINT uq_notification UNIQUE (user_id, type, item_id, related_item_id)
);

CREATE INDEX idx_notifications_user   ON notifications (user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications (user_id) WHERE read_at IS NULL;
