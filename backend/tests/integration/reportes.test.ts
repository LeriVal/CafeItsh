import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { limitesDiaMx } from '../../src/services/reportes.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
const dia = '2030-04-01'
let adminToken = ''
let cajeroToken = ''
let cocineroToken = ''
let clienteToken = ''
let platoA = 0
let platoB = 0
let menuA = 0
let menuB = 0

async function estado(nombre: string): Promise<number> {
  const [r] = await pool.query('SELECT id FROM estado_pedido WHERE nombre = ?', [nombre])
  return (r as Array<{ id: number }>)[0].id
}

interface Paso {
  estado: string
  hora: string
}

async function pedido(
  clave: string,
  tipo: 'anticipado' | 'mostrador',
  estadoFinal: string,
  total: string,
  lineas: Array<[number, number, string]>,
  pasos: Paso[],
  duenio: number | null,
): Promise<void> {
  const [ins] = await pool.query(
    `INSERT INTO pedido (numero, tipo, estado_id, usuario_id, fecha_recoleccion, total, creado_en)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      `${clave}-${sufijo}`,
      tipo,
      await estado(estadoFinal),
      tipo === 'anticipado' ? duenio : null,
      tipo === 'anticipado' ? `${dia} 20:00:00` : null,
      total,
      `${dia} 18:00:00`,
    ],
  )
  const id = (ins as { insertId: number }).insertId
  for (const [menu, cantidad, precio] of lineas) {
    await pool.query(
      `INSERT INTO pedido_detalle (pedido_id, menu_dia_id, cantidad, precio_unitario, subtotal)
       VALUES (?, ?, ?, ?, ?)`,
      [id, menu, cantidad, precio, (Number(precio) * cantidad).toFixed(2)],
    )
  }
  let anterior: number | null = null
  for (const p of pasos) {
    const nuevo = await estado(p.estado)
    await pool.query(
      `INSERT INTO pedido_estado_historial (pedido_id, estado_anterior_id, estado_nuevo_id, fecha)
       VALUES (?, ?, ?, ?)`,
      [id, anterior, nuevo, `${dia} ${p.hora}`],
    )
    anterior = nuevo
  }
}

beforeAll(async () => {
  env = await levantar()
  adminToken = (await env.usuario(`rep.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  cajeroToken = (await env.usuario(`rep.caja.${sufijo}@itsh.edu.mx`, 'cajero')).token
  cocineroToken = (await env.usuario(`rep.coc.${sufijo}@itsh.edu.mx`, 'cocinero')).token
  const cliente = await env.usuario(`rep.cli.${sufijo}@itsh.edu.mx`, 'usuario')
  clienteToken = cliente.token

  const [a] = await pool.query("INSERT INTO platillo (nombre, categoria) VALUES (?, 'Comida')", [`Rep A ${sufijo}`])
  const [b] = await pool.query("INSERT INTO platillo (nombre, categoria) VALUES (?, 'Comida')", [`Rep B ${sufijo}`])
  platoA = (a as { insertId: number }).insertId
  platoB = (b as { insertId: number }).insertId
  const [ma] = await pool.query('INSERT INTO menu_dia (fecha, platillo_id, precio) VALUES (?, ?, 20)', [dia, platoA])
  const [mb] = await pool.query('INSERT INTO menu_dia (fecha, platillo_id, precio) VALUES (?, ?, 15)', [dia, platoB])
  menuA = (ma as { insertId: number }).insertId
  menuB = (mb as { insertId: number }).insertId

  // P1 anticipado entregado: cola 3 min, preparación 7 min, pedido→entrega 20 min.
  await pedido('T1', 'anticipado', 'Entregado', '55.00', [[menuA, 2, '20.00'], [menuB, 1, '15.00']], [
    { estado: 'Pendiente', hora: '18:00:00' },
    { estado: 'Pagado', hora: '18:00:00' },
    { estado: 'En preparación', hora: '18:03:00' },
    { estado: 'Listo', hora: '18:10:00' },
    { estado: 'Entregado', hora: '18:20:00' },
  ], cliente.id)
  // P2 mostrador listo: cola 7 min, preparación 5 min.
  await pedido('T2', 'mostrador', 'Listo', '40.00', [[menuA, 2, '20.00']], [
    { estado: 'Pagado', hora: '18:00:00' },
    { estado: 'En preparación', hora: '18:07:00' },
    { estado: 'Listo', hora: '18:12:00' },
  ], null)
  // P3 cancelado y P4 pendiente: no suman en ventas.
  await pedido('T3', 'anticipado', 'Cancelado', '100.00', [[menuA, 5, '20.00']], [
    { estado: 'Pendiente', hora: '18:00:00' },
    { estado: 'Cancelado', hora: '18:01:00' },
  ], cliente.id)
  await pedido('T4', 'anticipado', 'Pendiente', '20.00', [[menuA, 1, '20.00']], [
    { estado: 'Pendiente', hora: '18:00:00' },
  ], cliente.id)
})

afterAll(async () => {
  await pool.query('DELETE FROM pedido WHERE numero LIKE ?', [`T_-${sufijo}`])
  await pool.query('DELETE FROM menu_dia WHERE fecha = ?', [dia])
  await pool.query('DELETE FROM platillo WHERE id IN (?, ?)', [platoA, platoB])
  await env.cerrar()
})

describe('límites del día del plantel', () => {
  it('el día de Ciudad de México empieza a las 06:00 UTC', () => {
    expect(limitesDiaMx(dia)).toEqual({ desde: '2030-04-01 06:00:00', hasta: '2030-04-02 06:00:00' })
  })
})

describe('reporte del día', () => {
  it('suma solo pedidos pagados y no cancelados', async () => {
    const r = await env.api(`/api/reportes/dia?fecha=${dia}`, adminToken)
    expect(r.status).toBe(200)
    const cuerpo = r.body as {
      ventas: { total: string; pedidos: number; ticketPromedio: string }
      porTipo: Array<{ tipo: string; pedidos: number; total: string }>
      porEstado: Array<{ estado: string; pedidos: number }>
      porPlatillo: Array<{ nombre: string; cantidad: number; importe: string }>
      tiempos: { esperaPromedioMin: number; preparacionPromedioMin: number; totalPromedioMin: number }
    }
    expect(cuerpo.ventas).toEqual({ total: '95.00', pedidos: 2, ticketPromedio: '47.50' })
    expect(cuerpo.porTipo).toEqual(
      expect.arrayContaining([
        { tipo: 'anticipado', pedidos: 1, total: '55.00' },
        { tipo: 'mostrador', pedidos: 1, total: '40.00' },
      ]),
    )
    const estados = Object.fromEntries(cuerpo.porEstado.map((e) => [e.estado, e.pedidos]))
    expect(estados).toMatchObject({ Entregado: 1, Listo: 1, Cancelado: 1, Pendiente: 1 })
  })

  it('agrupa por platillo ignorando cancelados', async () => {
    const r = await env.api(`/api/reportes/dia?fecha=${dia}`, cajeroToken)
    expect(r.status).toBe(200)
    const platos = (r.body as { porPlatillo: Array<{ nombre: string; cantidad: number; importe: string }> })
      .porPlatillo
    expect(platos[0]).toEqual({ nombre: `Rep A ${sufijo}`, cantidad: 4, importe: '80.00' })
    expect(platos[1]).toEqual({ nombre: `Rep B ${sufijo}`, cantidad: 1, importe: '15.00' })
  })

  it('calcula los tiempos promedio de cola, preparación y entrega', async () => {
    const r = await env.api(`/api/reportes/dia?fecha=${dia}`, adminToken)
    const t = (r.body as { tiempos: Record<string, number> }).tiempos
    expect(t.esperaPromedioMin).toBe(5)
    expect(t.preparacionPromedioMin).toBe(6)
    expect(t.totalPromedioMin).toBe(20)
  })

  it('un día sin pedidos devuelve ceros y tiempos nulos', async () => {
    const r = await env.api('/api/reportes/dia?fecha=2030-05-05', adminToken)
    expect(r.status).toBe(200)
    expect(r.body).toMatchObject({
      ventas: { total: '0.00', pedidos: 0, ticketPromedio: '0.00' },
      tiempos: { esperaPromedioMin: null, preparacionPromedioMin: null, totalPromedioMin: null },
    })
  })

  it('exporta CSV con BOM, acentos y las cifras del día', async () => {
    const res = await fetch(`${env.base}/api/reportes/dia.csv?fecha=${dia}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain(`reporte-${dia}.csv`)
    const bytes = new Uint8Array(await res.clone().arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]) // BOM UTF-8 para Excel
    const texto = await res.text()
    expect(texto).toContain('Ventas totales,95.00')
    expect(texto).toContain('Preparación promedio (min),6')
    expect(texto).toContain(`Rep A ${sufijo},4,80.00`)
  })

  it('solo administrador y cajero; fecha inválida 400', async () => {
    expect((await env.api(`/api/reportes/dia?fecha=${dia}`, cocineroToken)).status).toBe(403)
    expect((await env.api(`/api/reportes/dia?fecha=${dia}`, clienteToken)).status).toBe(403)
    expect((await env.api(`/api/reportes/dia?fecha=${dia}`)).status).toBe(401)
    expect((await env.api('/api/reportes/dia?fecha=01-04-2030', adminToken)).status).toBe(400)
  })
})
