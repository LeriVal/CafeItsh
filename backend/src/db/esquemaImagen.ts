import type { RowDataPacket } from 'mysql2/promise'
import { pool } from './pool.js'

const MIGRACION_IMAGEN = '007_imagen_platillo.sql'

const MIGRACION_FOTOS = '008_fotos_platillos.sql'

const FOTOS_INICIALES: Array<[nombre: string, archivo: string]> = [
  ['Gordita de chicharrón', 'gordita-de-chicharron'],
  ['Gordita de frijol', 'gordita-de-frijol'],
  ['Quesadilla de queso', 'quesadilla-de-queso'],
  ['Torta de jamón', 'torta-de-jamon'],
  ['Café de olla', 'cafe-de-olla'],
  ['Jugo de naranja', 'jugo-de-naranja'],
  ['Agua de horchata', 'agua-de-horchata'],
  ['Pan con huevo', 'pan-con-huevo'],
]

const TODAS_LAS_FOTOS: Array<[nombre: string, archivo: string]> = [
  ...FOTOS_INICIALES,
  ['Agua de jamaica', 'agua-de-jamaica'],
  ['Chilaquiles verdes', 'chilaquiles-verdes'],
  ['Molletes', 'molletes'],
]

/**
 * Rellena una sola vez las fotos de los platillos que sigan sin imagen, aunque la
 * columna ya existiera. Después no vuelve a tocarlas, para respetar a quien las
 * quite desde administración. Espeja `migrations/008_fotos_platillos.sql`.
 */
async function asignarFotosFaltantes(): Promise<void> {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       nombre      VARCHAR(100) NOT NULL PRIMARY KEY,
       aplicado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     ) ENGINE=InnoDB`,
  )
  const [aplicada] = await pool.query<RowDataPacket[]>(
    'SELECT 1 FROM schema_migrations WHERE nombre = ?',
    [MIGRACION_FOTOS],
  )
  if (aplicada.length > 0) return
  for (const [nombre, archivo] of TODAS_LAS_FOTOS) {
    await pool.query(
      "UPDATE platillo SET imagen = ? WHERE nombre = ? AND (imagen IS NULL OR imagen = '')",
      [`/img/platillos/${archivo}.jpg`, nombre],
    )
  }
  await pool.query('INSERT IGNORE INTO schema_migrations (nombre) VALUES (?)', [MIGRACION_FOTOS])
}

/**
 * Garantiza al arrancar la columna `platillo.imagen` (FR-039) y, solo cuando la
 * crea, asigna las fotos iniciales. Espeja `migrations/007_imagen_platillo.sql`.
 */
export async function asegurarEsquemaImagen(): Promise<void> {
  const [cols] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS n FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'platillo' AND column_name = 'imagen'`,
  )
  if (Number((cols[0] as { n: number }).n) === 0) {
    try {
      await pool.query('ALTER TABLE platillo ADD COLUMN imagen VARCHAR(255) NULL AFTER descripcion')
      for (const [nombre, archivo] of FOTOS_INICIALES) {
        await pool.query('UPDATE platillo SET imagen = ? WHERE nombre = ? AND imagen IS NULL', [
          `/img/platillos/${archivo}.jpg`,
          nombre,
        ])
      }
    } catch (err) {
      // 1060: columna duplicada (otra instancia la creó a la vez).
      if ((err as { errno?: number }).errno !== 1060) throw err
    }
  }
  try {
    await pool.query('INSERT IGNORE INTO schema_migrations (nombre) VALUES (?)', [MIGRACION_IMAGEN])
  } catch {
    // Sin tabla schema_migrations (BD sin corredor): no es necesario registrar.
  }
  await asignarFotosFaltantes()
}
