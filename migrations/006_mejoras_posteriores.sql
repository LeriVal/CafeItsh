-- ============================================================
-- 006_mejoras_posteriores.sql
-- Tablas de las mejoras posteriores al MVP (spec 001, FR-032, FR-033, FR-035):
--   configuracion      hora de corte y cupo por franja (FR-035)
--   push_suscripcion   notificaciones push del navegador (FR-032)
--   restablecer_token  recuperación de contraseña (FR-033)
-- Idempotente. El servidor también las crea al arrancar
-- (backend/src/db/esquemaExtra.ts); debe mantenerse igual a este archivo.
-- ============================================================

CREATE TABLE IF NOT EXISTS configuracion (
  clave          VARCHAR(50) NOT NULL PRIMARY KEY,
  valor          VARCHAR(100) NOT NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS push_suscripcion (
  id         INTEGER AUTO_INCREMENT PRIMARY KEY,
  usuario_id INTEGER NOT NULL,
  endpoint   VARCHAR(500) NOT NULL,
  p256dh     VARCHAR(200) NOT NULL,
  auth       VARCHAR(100) NOT NULL,
  creado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_push_endpoint (endpoint),
  KEY idx_push_usuario (usuario_id),
  CONSTRAINT fk_push_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS restablecer_token (
  id         INTEGER AUTO_INCREMENT PRIMARY KEY,
  usuario_id INTEGER NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en  DATETIME NOT NULL,
  usado_en   DATETIME NULL,
  creado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_restablecer_hash (token_hash),
  KEY idx_restablecer_usuario (usuario_id),
  CONSTRAINT fk_restablecer_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
) ENGINE=InnoDB;
