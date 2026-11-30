import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../src/app.js'
import { AVISO_VERSION } from '../../src/avisoPrivacidad.js'
import { pool } from '../../src/db/pool.js'

let server: Server
let base = ''
const sufijo = Date.now().toString(36)
const correoA = `prueba.aviso.${sufijo}.a@itsh.edu.mx`
const correoB = `prueba.aviso.${sufijo}.b@itsh.edu.mx`
const password = 'Clave1234'

function post(path: string, body: unknown, token?: string) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
}

async function registrar(correo: string) {
  const res = await post('/api/auth/register', { nombre: 'Prueba Aviso', correo, password })
  expect(res.status).toBe(201)
}

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  base = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await pool.query("DELETE FROM usuario WHERE correo LIKE 'prueba.aviso.%@itsh.edu.mx'")
  await pool.end()
  server.close()
})

describe('aviso de privacidad', () => {
  it('una cuenta recién registrada no puede iniciar sesión sin aceptar', async () => {
    await registrar(correoA)
    const res = await post('/api/auth/login', { correo: correoA, password })
    expect(res.status).toBe(403)
    const body = (await res.json()) as { error: { code: string }; token?: string }
    expect(body.error.code).toBe('AVISO_PENDIENTE')
    expect(body.token).toBeUndefined()
  })

  it('aceptar con contraseña errónea no concede nada', async () => {
    const res = await post('/api/auth/aceptar-aviso', {
      correo: correoA,
      password: 'Otra12345',
      version: AVISO_VERSION,
    })
    expect(res.status).toBe(401)
  })

  it('rechaza una versión distinta de la vigente', async () => {
    const res = await post('/api/auth/aceptar-aviso', { correo: correoA, password, version: '0.1' })
    expect(res.status).toBe(400)
  })

  it('al aceptar se abre la sesión, queda constancia y el login funciona', async () => {
    const res = await post('/api/auth/aceptar-aviso', { correo: correoA, password, version: AVISO_VERSION })
    expect(res.status).toBe(200)
    const { token } = (await res.json()) as { token: string }
    expect(token).toBeTruthy()

    const [rows] = await pool.query('SELECT aviso_version, aviso_aceptado_en FROM usuario WHERE correo = ?', [
      correoA,
    ])
    const fila = (rows as Array<{ aviso_version: string; aviso_aceptado_en: Date }>)[0]
    expect(fila.aviso_version).toBe(AVISO_VERSION)
    expect(fila.aviso_aceptado_en).toBeInstanceOf(Date)

    const login = await post('/api/auth/login', { correo: correoA, password })
    expect(login.status).toBe(200)
  })

  it('un token de una cuenta con aviso desactualizado deja de servir', async () => {
    const login = await post('/api/auth/login', { correo: correoA, password })
    const { token } = (await login.json()) as { token: string }
    await pool.query("UPDATE usuario SET aviso_version = '0.0' WHERE correo = ?", [correoA])
    const me = await fetch(`${base}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
    expect(me.status).toBe(403)
    const body = (await me.json()) as { error: { code: string } }
    expect(body.error.code).toBe('AVISO_PENDIENTE')
  })

  it('rechazar el aviso elimina la cuenta nueva: no se crea la cuenta', async () => {
    await registrar(correoB)
    const res = await post('/api/auth/rechazar-aviso', { correo: correoB, password })
    expect(res.status).toBe(204)
    const [rows] = await pool.query('SELECT id FROM usuario WHERE correo = ?', [correoB])
    expect((rows as unknown[]).length).toBe(0)
    const login = await post('/api/auth/login', { correo: correoB, password })
    expect(login.status).toBe(401)
  })

  it('rechazar no borra una cuenta que ya había aceptado', async () => {
    await pool.query('UPDATE usuario SET aviso_version = ? WHERE correo = ?', [AVISO_VERSION, correoA])
    const res = await post('/api/auth/rechazar-aviso', { correo: correoA, password })
    expect(res.status).toBe(204)
    const [rows] = await pool.query('SELECT id FROM usuario WHERE correo = ?', [correoA])
    expect((rows as unknown[]).length).toBe(1)
  })
})
