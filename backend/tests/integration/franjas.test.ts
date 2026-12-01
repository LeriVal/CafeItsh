import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { hoyMx } from '../../src/services/menu.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
let adminToken = ''
let clienteToken = ''
let cajeroToken = ''
let linea = 0
const creados: number[] = []
let originales: Array<{ clave: string; valor: string }> = []

const FRANJA_MS = 15 * 60 * 1000
/** Instante dentro de una franja de 15 min alineada, a ~5 h (lejos de pedidos reales). */
function franja(offset = 0): number {
  return Math.ceil((Date.now() + 5 * 60 * 60 * 1000) / FRANJA_MS) * FRANJA_MS + offset * FRANJA_MS
}

async function config(cuerpo: Record<string, unknown>) {
  return env.api('/api/configuracion', adminToken, { method: 'PUT', body: JSON.stringify(cuerpo) })
}

async function pedir(instante: number, token = clienteToken) {
  return env.api('/api/pedidos', token, {
    method: 'POST',
    body: JSON.stringify({
      items: [{ menuDiaId: linea, cantidad: 1 }],
      fechaRecoleccion: new Date(instante + 60 * 1000).toISOString(),
    }),
  })
}

beforeAll(async () => {
  env = await levantar()
  adminToken = (await env.usuario(`fra.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  clienteToken = (await env.usuario(`fra.cli.${sufijo}@itsh.edu.mx`, 'usuario')).token
  cajeroToken = (await env.usuario(`fra.caja.${sufijo}@itsh.edu.mx`, 'cajero')).token
  const [rows] = await pool.query(
    'SELECT id FROM menu_dia WHERE fecha = ? AND disponible = TRUE ORDER BY id LIMIT 1',
    [hoyMx()],
  )
  linea = (rows as Array<{ id: number }>)[0].id
  const [cfg] = await pool.query('SELECT clave, valor FROM configuracion')
  originales = cfg as Array<{ clave: string; valor: string }>
  await pool.query('DELETE FROM configuracion')
})

afterAll(async () => {
  if (creados.length > 0) {
    await pool.query('DELETE FROM pago WHERE pedido_id IN (?)', [creados])
    await pool.query('DELETE FROM pedido WHERE id IN (?)', [creados])
  }
  await pool.query('DELETE FROM configuracion')
  for (const o of originales) {
    await pool.query('INSERT INTO configuracion (clave, valor) VALUES (?, ?)', [o.clave, o.valor])
  }
  await env.cerrar()
})

function registrar(r: { body: unknown }) {
  const id = (r.body as { pedido?: { id: number } }).pedido?.id
  if (id) creados.push(id)
}

describe('configuración de pedidos anticipados', () => {
  it('por defecto no hay límites y la franja es de 15 minutos', async () => {
    const r = await env.api('/api/configuracion', adminToken)
    expect(r.status).toBe(200)
    expect((r.body as { configuracion: unknown }).configuracion).toEqual({
      horaCorte: null,
      franjaMinutos: 15,
      cupoPorFranja: null,
    })
  })

  it('solo el administrador la ve y la cambia', async () => {
    expect((await env.api('/api/configuracion', clienteToken)).status).toBe(403)
    expect((await env.api('/api/configuracion', cajeroToken)).status).toBe(403)
    expect((await env.api('/api/configuracion')).status).toBe(401)
    const r = await env.api('/api/configuracion', cajeroToken, { method: 'PUT', body: '{}' })
    expect(r.status).toBe(403)
  })

  it('guarda, devuelve y borra los límites', async () => {
    const guardada = await config({ horaCorte: '11:30', franjaMinutos: 10, cupoPorFranja: 8 })
    expect(guardada.status).toBe(200)
    expect((guardada.body as { configuracion: unknown }).configuracion).toEqual({
      horaCorte: '11:30',
      franjaMinutos: 10,
      cupoPorFranja: 8,
    })
    const sinLimites = await config({ horaCorte: null, franjaMinutos: 15, cupoPorFranja: null })
    expect((sinLimites.body as { configuracion: unknown }).configuracion).toEqual({
      horaCorte: null,
      franjaMinutos: 15,
      cupoPorFranja: null,
    })
  })

  it('valida hora, franja y cupo', async () => {
    expect((await config({ horaCorte: '25:00' })).status).toBe(400)
    expect((await config({ horaCorte: '9:5' })).status).toBe(400)
    expect((await config({ franjaMinutos: 7 })).status).toBe(400)
    expect((await config({ cupoPorFranja: 0 })).status).toBe(400)
    expect((await config({ cupoPorFranja: 'ocho' })).status).toBe(400)
    expect((await config({ cupoPorFranja: 1.5 })).status).toBe(400)
  })
})

describe('hora de corte', () => {
  it('rechaza pedidos anticipados después de la hora de corte', async () => {
    await config({ horaCorte: '00:00', franjaMinutos: 15, cupoPorFranja: null })
    const r = await pedir(franja())
    expect(r.status).toBe(409)
    expect((r.body as { error: { code: string; message: string } }).error).toMatchObject({
      code: 'PEDIDOS_CERRADOS',
    })
    const franjas = await env.api('/api/pedidos/franjas', clienteToken)
    expect((franjas.body as { abierto: boolean }).abierto).toBe(false)
  })

  it('acepta pedidos si todavía no llega la hora de corte', async () => {
    await config({ horaCorte: '23:59', franjaMinutos: 15, cupoPorFranja: null })
    const r = await pedir(franja(1))
    expect(r.status).toBe(201)
    registrar(r)
  })
})

describe('cupo por franja', () => {
  it('rechaza la franja llena, sugiere la siguiente y no afecta a otras franjas', async () => {
    await config({ horaCorte: null, franjaMinutos: 15, cupoPorFranja: 1 })
    const primero = await pedir(franja(4))
    expect(primero.status).toBe(201)
    registrar(primero)
    const lleno = await pedir(franja(4))
    expect(lleno.status).toBe(409)
    const error = (lleno.body as { error: { code: string; message: string } }).error
    expect(error.code).toBe('FRANJA_LLENA')
    expect(error.message).toMatch(/ya está llena; la siguiente con lugar es a las \d{2}:\d{2}/)
    const otra = await pedir(franja(6))
    expect(otra.status).toBe(201)
    registrar(otra)
  })

  it('cancelar un pedido libera el lugar de la franja', async () => {
    const id = creados[creados.length - 1]
    const cancelar = await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    expect(cancelar.status).toBe(200)
    const reutiliza = await pedir(franja(6))
    expect(reutiliza.status).toBe(201)
    registrar(reutiliza)
  })

  it('pedidos simultáneos no rebasan el cupo', async () => {
    await config({ horaCorte: null, franjaMinutos: 15, cupoPorFranja: 2 })
    const respuestas = await Promise.all(Array.from({ length: 6 }, () => pedir(franja(10))))
    respuestas.forEach(registrar)
    const codigos = respuestas.map((r) => r.status)
    expect(codigos.filter((c) => c === 201)).toHaveLength(2)
    expect(codigos.filter((c) => c === 409)).toHaveLength(4)
    const [n] = await pool.query(
      `SELECT COUNT(*) AS n FROM pedido p JOIN estado_pedido e ON e.id = p.estado_id
       WHERE p.tipo = 'anticipado' AND e.nombre <> 'Cancelado' AND p.fecha_recoleccion >= ? AND p.fecha_recoleccion < ?`,
      [
        new Date(franja(10)).toISOString().slice(0, 19).replace('T', ' '),
        new Date(franja(11)).toISOString().slice(0, 19).replace('T', ' '),
      ],
    )
    expect(Number((n as Array<{ n: number }>)[0].n)).toBe(2)
  })

  it('sin cupo configurado no hay límite por franja', async () => {
    await config({ horaCorte: null, franjaMinutos: 15, cupoPorFranja: null })
    const respuestas = await Promise.all(Array.from({ length: 3 }, () => pedir(franja(14))))
    respuestas.forEach(registrar)
    expect(respuestas.map((r) => r.status)).toEqual([201, 201, 201])
  })
})

describe('disponibilidad de franjas para el cliente', () => {
  it('lista las próximas franjas e indica cuáles están llenas', async () => {
    await config({ horaCorte: null, franjaMinutos: 15, cupoPorFranja: 1 })
    const r = await env.api('/api/pedidos/franjas', clienteToken)
    expect(r.status).toBe(200)
    const cuerpo = r.body as {
      abierto: boolean
      franjaMinutos: number
      cupoPorFranja: number
      franjas: Array<{ inicio: string; ocupados: number; llena: boolean }>
    }
    expect(cuerpo.abierto).toBe(true)
    expect(cuerpo.franjaMinutos).toBe(15)
    expect(cuerpo.cupoPorFranja).toBe(1)
    expect(cuerpo.franjas).toHaveLength(8)
    // La primera franja respeta los 10 minutos de anticipación.
    expect(Date.parse(cuerpo.franjas[0].inicio)).toBeGreaterThanOrEqual(Date.now() + 10 * 60 * 1000)
    expect(cuerpo.franjas.every((f) => typeof f.llena === 'boolean')).toBe(true)
  })

  it('solo los clientes consultan las franjas', async () => {
    expect((await env.api('/api/pedidos/franjas', cajeroToken)).status).toBe(403)
    expect((await env.api('/api/pedidos/franjas')).status).toBe(401)
  })
})
