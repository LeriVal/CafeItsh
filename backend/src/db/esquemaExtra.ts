import { pool } from './pool.js'

/**
 * Tablas de las mejoras posteriores al MVP (FR-032, FR-033, FR-035). Cada
 * sentencia es idempotente (`CREATE TABLE IF NOT EXISTS`) y espeja la migración
 * `migrations/006_mejoras_posteriores.sql`: al arrancar, el servidor las crea si
 * faltan para que un despliegue no dependa de correr migraciones a mano.
 */
export const DDL_EXTRA: string[] = [
  `CREATE TABLE IF NOT EXISTS configuracion (
     clave          VARCHAR(50) NOT NULL PRIMARY KEY,
     valor          VARCHAR(100) NOT NULL,
     actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
   ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS push_suscripcion (
     id         INTEGER AUTO_INCREMENT PRIMARY KEY,
     usuario_id INTEGER NOT NULL,
     endpoint   VARCHAR(500) NOT NULL,
     p256dh     VARCHAR(200) NOT NULL,
     auth       VARCHAR(100) NOT NULL,
     creado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
     UNIQUE KEY uq_push_endpoint (endpoint),
     KEY idx_push_usuario (usuario_id),
     CONSTRAINT fk_push_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
   ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS restablecer_token (
     id         INTEGER AUTO_INCREMENT PRIMARY KEY,
     usuario_id INTEGER NOT NULL,
     token_hash CHAR(64) NOT NULL,
     expira_en  DATETIME NOT NULL,
     usado_en   DATETIME NULL,
     creado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
     UNIQUE KEY uq_restablecer_hash (token_hash),
     KEY idx_restablecer_usuario (usuario_id),
     CONSTRAINT fk_restablecer_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
   ) ENGINE=InnoDB`,
]

/** Crea las tablas de las mejoras si no existen. Seguro de repetir. */
export async function asegurarEsquemaExtra(): Promise<void> {
  for (const ddl of DDL_EXTRA) {
    await pool.query(ddl)
  }
  try {
    await pool.query('INSERT IGNORE INTO schema_migrations (nombre) VALUES (?)', [
      '006_mejoras_posteriores.sql',
    ])
  } catch {
    // Sin tabla schema_migrations (BD sin corredor): no es necesario registrar.
  }
}
