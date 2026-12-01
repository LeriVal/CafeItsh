import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
let adminToken = ''
let clienteToken = ''
const sufijo = Date.now()
const origen = '2098-03-10'
const destino = '2098-03-11'
const ids: number[] = []

async function platillo(nombre: string, activo = true): Promise<number> {
  const [r] = await pool.query('INSERT INTO platillo (nombre, categoria, activo) VALUES (?, ?, ?)', [
    `${nombre} ${sufijo}`,
    'Comida',
    activo,
  ])
  const id = (r as { insertId: number }).insertId
  ids.push(id)
  return id
}

beforeAll(async () => {
  env = await levantar()
  adminToken = (await env.usuario(`copia.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  clienteToken = (await env.usuario(`copia.cli.${sufijo}@itsh.edu.mx`, 'usuario')).token
  const a = await platillo('Copia A')
  const b = await platillo('Copia B')
  const inactivo = await platillo('Copia C', false)
  await pool.query(
    `INSERT INTO menu_dia (fecha, platillo_id, precio, disponible, especial) VALUES
     (?, ?, 21.50, TRUE, TRUE), (?, ?, 30.00, FALSE, FALSE), (?, ?, 11.00, TRUE, FALSE)`,
    [origen, a, origen, b, origen, inactivo],
  )
})

afterAll(async () => {
  await pool.query('DELETE FROM menu_dia WHERE fecha IN (?, ?)', [origen, destino])
  await pool.query('DELETE FROM platillo WHERE id IN (?)', [ids])
  await env.cerrar()
})

describe('copiar menú del último día publicado', () => {
  it('solo el administrador puede copiar', async () => {
    const r = await env.api('/api/menu/copiar', clienteToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: destino }),
    })
    expect(r.status).toBe(403)
    const sin = await env.api('/api/menu/copiar', undefined, { method: 'POST', body: '{}' })
    expect(sin.status).toBe(401)
  })

  it('copia precio, especial y disponibilidad, y omite platillos inactivos', async () => {
    const r = await env.api('/api/menu/copiar', adminToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: destino }),
    })
    expect(r.status).toBe(201)
    const cuerpo = r.body as {
      fecha: string
      desde: string
      copiadas: number
      omitidas: number
      lineas: Array<{ precio: string; especial: boolean; disponible: boolean; platillo: { nombre: string } }>
    }
    expect(cuerpo.fecha).toBe(destino)
    expect(cuerpo.desde).toBe(origen)
    expect(cuerpo.copiadas).toBe(2)
    expect(cuerpo.omitidas).toBe(1)
    const a = cuerpo.lineas.find((l) => l.platillo.nombre.startsWith('Copia A'))
    const b = cuerpo.lineas.find((l) => l.platillo.nombre.startsWith('Copia B'))
    expect(a).toMatchObject({ precio: '21.50', especial: true, disponible: true })
    expect(b).toMatchObject({ precio: '30.00', especial: false, disponible: false })
    expect(cuerpo.lineas.some((l) => l.platillo.nombre.startsWith('Copia C'))).toBe(false)
  })

  it('copiar de nuevo no duplica platillos ya presentes', async () => {
    const r = await env.api('/api/menu/copiar', adminToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: destino }),
    })
    expect(r.status).toBe(201)
    expect((r.body as { copiadas: number }).copiadas).toBe(0)
    const menu = await env.api(`/api/menu?fecha=${destino}`, clienteToken)
    expect((menu.body as { lineas: unknown[] }).lineas).toHaveLength(2)
  })

  it('valida fechas y origen sin platillos', async () => {
    const igual = await env.api('/api/menu/copiar', adminToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: destino, desde: destino }),
    })
    expect(igual.status).toBe(400)
    const mala = await env.api('/api/menu/copiar', adminToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: '11-03-2098' }),
    })
    expect(mala.status).toBe(400)
    const vacio = await env.api('/api/menu/copiar', adminToken, {
      method: 'POST',
      body: JSON.stringify({ fecha: destino, desde: '2098-01-01' }),
    })
    expect(vacio.status).toBe(404)
  })
})
