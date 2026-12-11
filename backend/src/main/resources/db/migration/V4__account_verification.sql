-- =====================================================================
--  LostMedia - Verificación de cuenta por código de email
-- =====================================================================

CREATE TABLE verification_codes (
    id         BIGSERIAL PRIMARY KEY,
    email      VARCHAR(160) NOT NULL,
    code       VARCHAR(6)   NOT NULL,
    expires_at TIMESTAMPTZ  NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_verification_email UNIQUE (email)
);
