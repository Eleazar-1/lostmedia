-- =====================================================================
--  LostMedia - Se elimina la verificación de cuenta por código de email
--  (el registro vuelve a ser directo, sin código).
-- =====================================================================

DROP TABLE IF EXISTS verification_codes;
