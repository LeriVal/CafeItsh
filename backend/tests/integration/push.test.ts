import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { hoyMx } from '../../src/services/menu.js'
import { establecerEnviadorPush } from '../../src/services/push.js'
import type { CargaPush, ResultadoEnvio, SuscripcionPush } from '../../src/services/push.js'
import { levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
let clienteToken = ''
let clienteId = 0
let otroToken = ''
let otroId = 0
let adminToken = ''
let cajeroToken = ''
let linea = 0
const creados: number[] = []
const enviados: Array<{ sub: SuscripcionPush; carga: CargaPush }> = []
let resultado: (sub: SuscripcionPush) => ResultadoEnvio | 'lanza' = () => 'ok'
const claveOriginal = process.env.VAPID_PUBLIC_KEY
const privadaOriginal = process.env.VAPID_PRIVATE_KEY

const sub = (n: number, endpoint = `https://push.ejemplo.test/${sufijo}/${n}`) => ({
  endpoint,
  keys: { p256dh: `p256dh-${n}`, auth: `auth-${n}` },
})

async function suscribir(token: string, s: unknown) {
  return env.api('/api/push/suscripcion', token, { method: 'POST', body: JSON.stringify(s) })
}

async function pedidoListo(): Promise<number> {
  const crear = await env.api('/api/pedidos', clienteToken, {
    method: 'POST',
    body: JSON.stringify({
      items: [{ menuDiaId: linea, cantidad: 1 }],
      fechaRecoleccion: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    }),
  })
  const id = (crear.body as { pedido: { id: number } }).pedido.id
  creados.push(id)
  await env.api(`/api/pedidos/${id}/pagar`, clienteToken, { method: 'POST', body: '{}' })
  await env.api(`/api/pedidos/${id}/estado`, adminToken, { method: 'PATCH', body: JSON.stringify({ estado: 'En preparación' }) })
  return id
}

async function marcarListo(id: number) {
  return env.api(`/api/pedidos/${id}/estado`, adminToken, { method: 'PATCH', body: JSON.stringify({ estado: 'Listo' }) })
}

async function suscripcionesDe(usuarioId: number): Promise<number> {
  const [r] = await pool.query('SELECT COUNT(*) AS n FROM push_suscripcion WHERE usuario_id = ?', [usuarioId])
  return Number((r as Array<{ n: number }>)[0].n)
}

beforeAll(async () => {
  process.env.VAPID_PUBLIC_KEY = 'clave-publica-de-prueba'
  process.env.VAPID_PRIVATE_KEY = 'clave-privada-de-prueba'
  establecerEnviadorPush(async (s, carga) => {
    enviados.push({ sub: s, carga })
    const r = resultado(s)
    if (r === 'lanza') throw new Error('falla simulada del servicio push')
    return r
  })
  env = await levantar()
  const cli = await env.usuario(`push.cli.${sufijo}@itsh.edu.mx`, 'usuario')
  clienteToken = cli.token
  clienteId = cli.id
  const otro = await env.usuario(`push.otro.${sufijo}@itsh.edu.mx`, 'usuario')
  otroToken = otro.token
  otroId = otro.id
  adminToken = (await env.usuario(`push.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  cajeroToken = (await env.usuario(`push.caja.${sufijo}@itsh.edu.mx`, 'cajero')).token
  const [rows] = await pool.query(
    'SELECT id FROM menu_dia WHERE fecha = ? AND disponible = TRUE ORDER BY id LIMIT 1',
    [hoyMx()],
  )
  linea = (rows as Array<{ id: number }>)[0].id
})

afterAll(async () => {
  establecerEnviadorPush(null)
  if (claveOriginal === undefined) delete process.env.VAPID_PUBLIC_KEY
  else process.env.VAPID_PUBLIC_KEY = claveOriginal
  if (privadaOriginal === undefined) delete process.env.VAPID_PRIVATE_KEY
  else process.env.VAPID_PRIVATE_KEY = privadaOriginal
  if (creados.length > 0) {
    await pool.query('DELETE FROM pago WHERE pedido_id IN (?)', [creados])
    await pool.query('DELETE FROM pedido WHERE id IN (?)', [creados])
  }
  await env.cerrar()
})

describe('suscripciones push', () => {
  it('entrega la clave pública y exige sesión de cliente', async () => {
    const r = await env.api('/api/push/clave', clienteToken)
    expect(r.status).toBe(200)
    expect((r.body as { clave: string }).clave).toBe('clave-publica-de-prueba')
    expect((await env.api('/api/push/clave')).status).toBe(401)
    expect((await env.api('/api/push/clave', cajeroToken)).status).toBe(403)
  })

  it('sin claves configuradas el push no está disponible', async () => {
    const publica = process.env.VAPID_PUBLIC_KEY
    delete process.env.VAPID_PUBLIC_KEY
    const clave = await env.api('/api/push/clave', clienteToken)
    expect((clave.body as { clave: string | null }).clave).toBeNull()
    expect((await suscribir(clienteToken, sub(0))).status).toBe(503)
    process.env.VAPID_PUBLIC_KEY = publica
  })

  it('guarda la suscripción, sin duplicar si se repite', async () => {
    expect((await suscribir(clienteToken, sub(1))).status).toBe(201)
    expect((await suscribir(clienteToken, sub(1))).status).toBe(201)
    expect(await suscripcionesDe(clienteId)).toBe(1)
  })

  it('si el dispositivo lo usa otra cuenta, la suscripción pasa a esa cuenta', async () => {
    expect((await suscribir(otroToken, sub(1))).status).toBe(201)
    expect(await suscripcionesDe(clienteId)).toBe(0)
    expect(await suscripcionesDe(otroId)).toBe(1)
    await env.api('/api/push/suscripcion', otroToken, {
      method: 'DELETE',
      body: JSON.stringify({ endpoint: sub(1).endpoint }),
    })
    expect(await suscripcionesDe(otroId)).toBe(0)
  })

  it('valida la suscripción', async () => {
    expect((await suscribir(clienteToken, { endpoint: 'http://inseguro.test/x', keys: { p256dh: 'a', auth: 'b' } })).status).toBe(400)
    expect((await suscribir(clienteToken, { endpoint: 'https://ok.test/x' })).status).toBe(400)
    expect((await suscribir(clienteToken, { endpoint: 'https://ok.test/x', keys: { p256dh: '', auth: 'b' } })).status).toBe(400)
    expect((await suscribir(clienteToken, { endpoint: `https://ok.test/${'x'.repeat(600)}`, keys: { p256dh: 'a', auth: 'b' } })).status).toBe(400)
    expect((await suscribir(clienteToken, null)).status).toBe(400)
  })

  it('cancelar la suscripción de otro endpoint no borra la propia', async () => {
    await suscribir(clienteToken, sub(2))
    await env.api('/api/push/suscripcion', clienteToken, { method: 'DELETE', body: JSON.stringify({ endpoint: sub(99).endpoint }) })
    expect(await suscripcionesDe(clienteId)).toBe(1)
    const sinBody = await env.api('/api/push/suscripcion', clienteToken, { method: 'DELETE', body: '{}' })
    expect(sinBody.status).toBe(400)
    await env.api('/api/push/suscripcion', clienteToken, { method: 'DELETE', body: JSON.stringify({ endpoint: sub(2).endpoint }) })
    expect(await suscripcionesDe(clienteId)).toBe(0)
  })
})

describe('aviso push al marcar el pedido como Listo', () => {
  it('notifica a todos los dispositivos del cliente con el folio y la ruta', async () => {
    await suscribir(clienteToken, sub(10))
    await suscribir(clienteToken, sub(11))
    enviados.length = 0
    resultado = () => 'ok'
    const id = await pedidoListo()
    const listo = await marcarListo(id)
    expect(listo.status).toBe(200)
    expect(enviados).toHaveLength(2)
    const numero = (listo.body as { pedido: { numero: string } }).pedido.numero
    expect(enviados[0].carga).toEqual({
      titulo: '¡Tu pedido está listo!',
      cuerpo: `Pedido ${numero}: ya puedes pasar a recogerlo.`,
      url: '/mis-pedidos',
    })
    expect(new Set(enviados.map((e) => e.sub.endpoint)).size).toBe(2)
    // El aviso en la aplicación sigue apareciendo (FR-023).
    const avisos = await env.api('/api/avisos', clienteToken)
    expect((avisos.body as { avisos: Array<{ numero: string }> }).avisos.some((a) => a.numero === numero)).toBe(true)
  })

  it('no envía nada al cliente que no activó las notificaciones', async () => {
    await pool.query('DELETE FROM push_suscripcion WHERE usuario_id = ?', [clienteId])
    enviados.length = 0
    const id = await pedidoListo()
    expect((await marcarListo(id)).status).toBe(200)
    expect(enviados).toHaveLength(0)
  })

  it('borra las suscripciones que el servicio push reporta como inexistentes', async () => {
    await suscribir(clienteToken, sub(20))
    await suscribir(clienteToken, sub(21))
    resultado = (s) => (s.endpoint.endsWith('/20') ? 'gone' : 'ok')
    const id = await pedidoListo()
    expect((await marcarListo(id)).status).toBe(200)
    expect(await suscripcionesDe(clienteId)).toBe(1)
    const [r] = await pool.query('SELECT endpoint FROM push_suscripcion WHERE usuario_id = ?', [clienteId])
    expect((r as Array<{ endpoint: string }>)[0].endpoint.endsWith('/21')).toBe(true)
  })

  it('un error temporal conserva la suscripción', async () => {
    resultado = () => 'error'
    const id = await pedidoListo()
    expect((await marcarListo(id)).status).toBe(200)
    expect(await suscripcionesDe(clienteId)).toBe(1)
  })

  it('si el envío lanza, el pedido igual queda Listo y el aviso en la app se crea', async () => {
    resultado = () => 'lanza'
    const id = await pedidoListo()
    const r = await marcarListo(id)
    expect(r.status).toBe(200)
    expect((r.body as { pedido: { estado: string } }).pedido.estado).toBe('Listo')
    const [av] = await pool.query('SELECT COUNT(*) AS n FROM notificacion WHERE pedido_id = ?', [id])
    expect(Number((av as Array<{ n: number }>)[0].n)).toBe(1)
  })
})
