import { afterAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'

/**
 * El código guarda y lee fechas asumiendo UTC. Si la sesión de MySQL o el cliente
 * usan otra zona (p. ej. America/Mexico_City en local), la hora de recogida y el
 * tiempo de espera de la cocina se desplazan 6 h. Estas pruebas lo impiden.
 */
describe('zona horaria de la conexión', () => {
  afterAll(async () => {
    await pool.end()
  })

  it('la sesión de MySQL trabaja en UTC', async () => {
    const [filas] = await pool.query<{ zona: string }[] & import('mysql2').RowDataPacket[]>(
      'SELECT @@session.time_zone AS zona',
    )
    expect(filas[0].zona).toBe('+00:00')
  })

  it('NOW() coincide con UTC_TIMESTAMP()', async () => {
    const [filas] = await pool.query<import('mysql2').RowDataPacket[]>(
      'SELECT TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()) AS dif',
    )
    expect(Number(filas[0].dif)).toBe(0)
  })

  it('un DATETIME guardado en UTC se lee como el mismo instante', async () => {
    const instante = new Date('2026-11-30T21:45:00.000Z')
    const [filas] = await pool.query<import('mysql2').RowDataPacket[]>('SELECT ? AS valor', [
      instante.toISOString().slice(0, 19).replace('T', ' '),
    ])
    const leido = new Date(`${String(filas[0].valor).replace(' ', 'T')}Z`)
    expect(leido.toISOString()).toBe(instante.toISOString())
  })
})
