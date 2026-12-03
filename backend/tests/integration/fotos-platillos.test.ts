import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { afterAll, describe, expect, it } from 'vitest'
import { asegurarEsquemaImagen } from '../../src/db/esquemaImagen.js'
import { pool } from '../../src/db/pool.js'

describe('fotos de platillos sin imagen (FR-039, migración 008)', () => {
  const ids: number[] = []

  async function crear(nombre: string, imagen: string | null): Promise<number> {
    const [r] = await pool.query<ResultSetHeader>(
      'INSERT INTO platillo (nombre, categoria, imagen, activo) VALUES (?, ?, ?, FALSE)',
      [nombre, 'Comida', imagen],
    )
    ids.push(r.insertId)
    return r.insertId
  }

  async function imagenDe(id: number): Promise<string | null> {
    const [filas] = await pool.query<RowDataPacket[]>('SELECT imagen FROM platillo WHERE id = ?', [id])
    return filas[0].imagen as string | null
  }

  const olvidarMigracion = () =>
    pool.query('DELETE FROM schema_migrations WHERE nombre = ?', ['008_fotos_platillos.sql'])

  afterAll(async () => {
    if (ids.length > 0) await pool.query('DELETE FROM platillo WHERE id IN (?)', [ids])
    await pool.end()
  })

  it('rellena las vacías, respeta las puestas y solo corre una vez', async () => {
    const vacia = await crear('Molletes', null)
    const propia = await crear('Molletes', 'https://example.com/propia.jpg')
    await olvidarMigracion()

    await asegurarEsquemaImagen()
    expect(await imagenDe(vacia)).toBe('/img/platillos/molletes.jpg')
    expect(await imagenDe(propia)).toBe('https://example.com/propia.jpg')

    await pool.query('UPDATE platillo SET imagen = NULL WHERE id = ?', [vacia])
    await asegurarEsquemaImagen()
    expect(await imagenDe(vacia)).toBeNull()
  })
})
