import 'dotenv/config'
import { pool } from '../src/db/pool.js'
import { asegurarEsquemaExtra } from '../src/db/esquemaExtra.js'
import { asegurarEsquemaImagen } from '../src/db/esquemaImagen.js'
import { hoyMx } from '../src/services/menu.js'

/**
 * Los tests operan sobre el menú de hoy; si la BD solo trae menús de días
 * pasados (p. ej. al día siguiente del seed), se replica el más reciente
 * para hoy. Idempotente (INSERT IGNORE + UNIQUE por fecha+platillo).
 */
async function asegurarMenuHoy(): Promise<void> {
  await pool.query(
    `INSERT IGNORE INTO menu_dia (fecha, platillo_id, precio, disponible, especial)
     SELECT ?, platillo_id, precio, disponible, especial
     FROM menu_dia WHERE fecha = (SELECT MAX(fecha) FROM menu_dia)`,
    [hoyMx()],
  )
  // Sin pool.end(): el pool es compartido y cada archivo lo cierra en afterAll.
}

await asegurarEsquemaExtra()
await asegurarEsquemaImagen()
await asegurarMenuHoy()
