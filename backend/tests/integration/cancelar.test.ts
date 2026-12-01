import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { hoyMx } from '../../src/services/menu.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
let clienteToken = ''
let otroToken = ''
let adminToken = ''
let cajeroToken = ''
let linea = 0
const creados: number[] = []

async function crearPedido(token = clienteToken): Promise<number> {
  const r = await env.api('/api/pedidos', token, {
    method: 'POST',
    body: JSON.stringify({
      items: [{ menuDiaId: linea, cantidad: 1 }],
      fechaRecoleccion: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    }),
  })
  expect(r.status).toBe(201)
  const id = (r.body as { pedido: { id: number } }).pedido.id
  creados.push(id)
  return id
}

async function pagar(id: number): Promise<void> {
  const r = await env.api(`/api/pedidos/${id}/pagar`, clienteToken, { method: 'POST', body: '{}' })
  expect(r.status).toBe(200)
}

beforeAll(async () => {
  env = await levantar()
  clienteToken = (await env.usuario(`can.cli.${sufijo}@itsh.edu.mx`, 'usuario')).token
  otroToken = (await env.usuario(`can.otro.${sufijo}@itsh.edu.mx`, 'usuario')).token
  adminToken = (await env.usuario(`can.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  cajeroToken = (await env.usuario(`can.caja.${sufijo}@itsh.edu.mx`, 'cajero')).token
  const [rows] = await pool.query(
    'SELECT id FROM menu_dia WHERE fecha = ? AND disponible = TRUE ORDER BY id LIMIT 1',
    [hoyMx()],
  )
  linea = (rows as Array<{ id: number }>)[0].id
})

afterAll(async () => {
  if (creados.length > 0) {
    await pool.query('DELETE FROM pago WHERE pedido_id IN (?)', [creados])
    await pool.query('DELETE FROM pedido WHERE id IN (?)', [creados])
  }
  await env.cerrar()
})

describe('cancelación por el cliente', () => {
  it('cancela un pedido pendiente sin reembolso', async () => {
    const id = await crearPedido()
    const r = await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    expect(r.status).toBe(200)
    const cuerpo = r.body as {
      pedido: { estado: string; detalle: Array<{ platilloId: number }> }
      reembolso: unknown
    }
    expect(cuerpo.pedido.estado).toBe('Cancelado')
    expect(cuerpo.reembolso).toBeNull()
    // "Pedir de nuevo" (FR-036) empareja por platillo, no por la línea del menú de aquel día.
    expect(typeof cuerpo.pedido.detalle[0].platilloId).toBe('number')
  })

  it('cancela un pedido pagado y reembolsa el total', async () => {
    const id = await crearPedido()
    await pagar(id)
    const r = await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    expect(r.status).toBe(200)
    const cuerpo = r.body as {
      pedido: { estado: string; total: string }
      reembolso: { referencia: string; monto: string }
    }
    expect(cuerpo.pedido.estado).toBe('Cancelado')
    expect(cuerpo.reembolso.referencia).toMatch(/^REF-SIM-/)
    expect(cuerpo.reembolso.monto).toBe(Number(cuerpo.pedido.total).toFixed(2))
  })

  it('el historial registra la cancelación', async () => {
    const id = await crearPedido()
    await pagar(id)
    await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    const [rows] = await pool.query(
      `SELECT e.nombre FROM pedido_estado_historial h JOIN estado_pedido e ON e.id = h.estado_nuevo_id
       WHERE h.pedido_id = ? ORDER BY h.id`,
      [id],
    )
    expect((rows as Array<{ nombre: string }>).map((r) => r.nombre)).toEqual([
      'Pendiente',
      'Pagado',
      'Cancelado',
    ])
  })

  it('no se puede cancelar cuando cocina ya empezó', async () => {
    const id = await crearPedido()
    await pagar(id)
    const prep = await env.api(`/api/pedidos/${id}/estado`, adminToken, {
      method: 'PATCH',
      body: JSON.stringify({ estado: 'En preparación' }),
    })
    expect(prep.status).toBe(200)
    const r = await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    expect(r.status).toBe(409)
    expect((r.body as { error: { code: string } }).error.code).toBe('INVALID_TRANSITION')
  })

  it('un pedido ya cancelado no se cancela dos veces', async () => {
    const id = await crearPedido()
    await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    const otra = await env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' })
    expect(otra.status).toBe(409)
  })

  it('otro cliente recibe 404 y los roles operativos 403', async () => {
    const id = await crearPedido()
    const ajeno = await env.api(`/api/pedidos/${id}/cancelar`, otroToken, { method: 'POST', body: '{}' })
    expect(ajeno.status).toBe(404)
    const caja = await env.api(`/api/pedidos/${id}/cancelar`, cajeroToken, { method: 'POST', body: '{}' })
    expect(caja.status).toBe(403)
    const sin = await env.api(`/api/pedidos/${id}/cancelar`, undefined, { method: 'POST', body: '{}' })
    expect(sin.status).toBe(401)
    const inexistente = await env.api('/api/pedidos/99999999/cancelar', clienteToken, {
      method: 'POST',
      body: '{}',
    })
    expect(inexistente.status).toBe(404)
  })

  it('cancelar y empezar la preparación a la vez dejan un solo resultado', async () => {
    const id = await crearPedido()
    await pagar(id)
    const [cancelar, preparar] = await Promise.all([
      env.api(`/api/pedidos/${id}/cancelar`, clienteToken, { method: 'POST', body: '{}' }),
      env.api(`/api/pedidos/${id}/estado`, adminToken, {
        method: 'PATCH',
        body: JSON.stringify({ estado: 'En preparación' }),
      }),
    ])
    const [rows] = await pool.query(
      'SELECT e.nombre FROM pedido p JOIN estado_pedido e ON e.id = p.estado_id WHERE p.id = ?',
      [id],
    )
    const final = (rows as Array<{ nombre: string }>)[0].nombre
    // O ganó la cancelación (y la preparación se rechazó) o ganó la preparación (y la cancelación se rechazó).
    if (final === 'Cancelado') {
      expect(cancelar.status).toBe(200)
      expect(preparar.status).toBe(409)
    } else {
      expect(final).toBe('En preparación')
      expect(preparar.status).toBe(200)
      expect(cancelar.status).toBe(409)
    }
  })
})
