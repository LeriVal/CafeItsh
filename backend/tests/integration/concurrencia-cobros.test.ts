import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { hoyMx } from '../../src/services/menu.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

/**
 * D-02: operaciones simultáneas sobre un mismo pedido dejan un solo resultado
 * válido; las demás se rechazan sin bloquear al resto (RF-03).
 */
let env: Entorno
const sufijo = Date.now()
let clienteToken = ''
let adminToken = ''
let linea = 0
const creados: number[] = []

async function nuevoPedido(): Promise<number> {
  const r = await env.api('/api/pedidos', clienteToken, {
    method: 'POST',
    body: JSON.stringify({
      items: [{ menuDiaId: linea, cantidad: 1 }],
      fechaRecoleccion: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    }),
  })
  const id = (r.body as { pedido: { id: number } }).pedido.id
  creados.push(id)
  return id
}

beforeAll(async () => {
  env = await levantar()
  clienteToken = (await env.usuario(`conc.cli.${sufijo}@itsh.edu.mx`, 'usuario')).token
  adminToken = (await env.usuario(`conc.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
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

describe('cobros simultáneos', () => {
  it('cinco cobros a la vez del mismo pedido: uno solo prospera y se registra un solo pago', async () => {
    const id = await nuevoPedido()
    const respuestas = await Promise.all(
      Array.from({ length: 5 }, () =>
        env.api(`/api/pedidos/${id}/pagar`, clienteToken, { method: 'POST', body: '{}' }),
      ),
    )
    const estados = respuestas.map((r) => r.status).sort()
    expect(estados.filter((s) => s === 200)).toHaveLength(1)
    expect(estados.filter((s) => s === 409)).toHaveLength(4)
    const [pagos] = await pool.query('SELECT COUNT(*) AS n FROM pago WHERE pedido_id = ?', [id])
    expect(Number((pagos as Array<{ n: number }>)[0].n)).toBe(1)
    const [est] = await pool.query(
      'SELECT e.nombre FROM pedido p JOIN estado_pedido e ON e.id = p.estado_id WHERE p.id = ?',
      [id],
    )
    expect((est as Array<{ nombre: string }>)[0].nombre).toBe('Pagado')
  })

  it('dos cambios de estado simultáneos al mismo pedido: solo uno se aplica', async () => {
    const id = await nuevoPedido()
    await env.api(`/api/pedidos/${id}/pagar`, clienteToken, { method: 'POST', body: '{}' })
    const respuestas = await Promise.all(
      Array.from({ length: 3 }, () =>
        env.api(`/api/pedidos/${id}/estado`, adminToken, {
          method: 'PATCH',
          body: JSON.stringify({ estado: 'En preparación' }),
        }),
      ),
    )
    const codigos = respuestas.map((r) => r.status).sort()
    expect(codigos).toEqual([200, 409, 409])
    const [hist] = await pool.query(
      `SELECT COUNT(*) AS n FROM pedido_estado_historial h JOIN estado_pedido e ON e.id = h.estado_nuevo_id
       WHERE h.pedido_id = ? AND e.nombre = 'En preparación'`,
      [id],
    )
    expect(Number((hist as Array<{ n: number }>)[0].n)).toBe(1)
  })

  it('un pedido bloqueado no impide que otro pedido se cobre al mismo tiempo', async () => {
    const [a, b] = [await nuevoPedido(), await nuevoPedido()]
    const respuestas = await Promise.all([
      env.api(`/api/pedidos/${a}/pagar`, clienteToken, { method: 'POST', body: '{}' }),
      env.api(`/api/pedidos/${a}/pagar`, clienteToken, { method: 'POST', body: '{}' }),
      env.api(`/api/pedidos/${b}/pagar`, clienteToken, { method: 'POST', body: '{}' }),
    ])
    expect(respuestas[2].status).toBe(200)
    expect(respuestas.slice(0, 2).map((r) => r.status).sort()).toEqual([200, 409])
  })
})
