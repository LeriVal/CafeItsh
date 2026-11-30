import type { RowDataPacket } from 'mysql2/promise'
import { pool } from './pool.js'

const MIGRACION_AVISO = '005_aviso_privacidad.sql'

/**
 * Garantiza al arrancar que `usuario` tenga las columnas del aviso de
 * privacidad (migración 005). Es idempotente y solo toca esas dos columnas:
 * evita que un despliegue del código se adelante a la migración manual en
 * la base de producción (login y requireAuth leen `aviso_version`).
 * No re-ejecuta el resto de migraciones (002 no es re-ejecutable).
 */
export async function asegurarEsquemaAviso(): Promise<void> {
  const [cols] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS n FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'usuario'
       AND column_name IN ('aviso_version', 'aviso_aceptado_en')`,
  )
  if (Number((cols[0] as { n: number }).n) < 2) {
    try {
      await pool.query(
        `ALTER TABLE usuario
           ADD COLUMN aviso_version VARCHAR(20) NULL,
           ADD COLUMN aviso_aceptado_en DATETIME NULL`,
      )
      console.log(`Esquema: columnas del aviso de privacidad creadas (${MIGRACION_AVISO})`)
    } catch (err) {
      // 1060: columna duplicada (otra instancia la creó a la vez).
      if ((err as { errno?: number }).errno !== 1060) throw err
    }
  }
  try {
    await pool.query('INSERT IGNORE INTO schema_migrations (nombre) VALUES (?)', [MIGRACION_AVISO])
  } catch {
    // Sin tabla schema_migrations (BD sin corredor): no es necesario registrar.
  }
}
