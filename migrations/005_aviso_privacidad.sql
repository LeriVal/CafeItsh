-- ============================================================
-- 005_aviso_privacidad.sql
-- Constancia de aceptación del aviso de privacidad por usuario.
-- NULL = aún no acepta (no puede iniciar sesión hasta aceptarlo).
-- Las cuentas existentes quedan en NULL a propósito: aceptan en su
-- próximo inicio de sesión.
-- ============================================================

ALTER TABLE usuario
  ADD COLUMN aviso_version VARCHAR(20) NULL,
  ADD COLUMN aviso_aceptado_en DATETIME NULL;
