import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../src/app.js'
import { pool } from '../../src/db/pool.js'
import { hashPassword } from '../../src/services/auth.js'

let server: Server
let base = ''

async function api(path: string, init?: RequestInit): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  return { status: res.status, body }
}

const correo = `prueba.login.${Date.now()}@itsh.edu.mx`

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  base = `http://localhost:${(server.address() as AddressInfo).port}`
  const hash = await hashPassword('Clave1234')
  await pool.query(
    `INSERT INTO usuario (nombre, correo, password_hash, activo, aviso_version, aviso_aceptado_en, rol_id)
     VALUES ('Prueba Login', ?, ?, TRUE, '1.0', NOW(), (SELECT id FROM rol WHERE nombre = 'cajero'))`,
    [correo, hash],
  )
})

afterAll(async () => {
  await pool.query(
    "DELETE FROM usuario WHERE correo = ? OR correo LIKE 'prueba.registro.%@itsh.edu.mx'",
    [correo],
  )
  await pool.end()
  server.close()
})

describe('POST /api/auth/login', () => {
  it('200 + token con credenciales válidas', async () => {
    const { status, body } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password: 'Clave1234' }),
    })
    expect(status).toBe(200)
    const data = body as { token: string; usuario: { rol: string } }
    expect(typeof data.token).toBe('string')
    expect(data.usuario.rol).toBe('cajero')
    expect(body).not.toHaveProperty('password_hash')
  })

  it('401 genérico con contraseña errónea', async () => {
    const { status, body } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password: 'Equivocada1' }),
    })
    expect(status).toBe(401)
    expect(body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña inválidos' },
    })
  })

  it('401 genérico con cuenta inexistente', async () => {
    const { status, body } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo: 'nadie@itsh.edu.mx', password: 'Clave1234' }),
    })
    expect(status).toBe(401)
    expect(body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña inválidos' },
    })
  })
})

describe('GET /api/auth/me', () => {  it('200 con token válido', async () => {
    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password: 'Clave1234' }),
    })
    const token = (login.body as { token: string }).token
    const { status, body } = await api('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(status).toBe(200)
    expect((body as { usuario: { correo: string } }).usuario.correo).toBe(correo)
  })

  it('401 sin token', async () => {
    const { status, body } = await api('/api/auth/me')
    expect(status).toBe(401)
    expect(body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Inicia sesión para continuar' },
    })
  })
})

describe('POST /api/auth/register', () => {
  const nuevo = `prueba.registro.${Date.now()}@itsh.edu.mx`

  it('201 crea cliente con rol usuario aunque se pida otro rol', async () => {
    const { status, body } = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre: 'Alumna Nueva', correo: nuevo, password: 'Clave1234', rol: 'administrador' }),
    })
    expect(status).toBe(201)
    const data = body as { usuario: { rol: string; correo: string } }
    expect(data.usuario.rol).toBe('usuario')
    expect(data.usuario.correo).toBe(nuevo)
    expect(body).not.toHaveProperty('password_hash')
    expect(JSON.stringify(body)).not.toContain('Clave1234')
  })

  it('la cuenta registrada inicia sesión y es cliente solo tras aceptar el aviso', async () => {
    const sinAceptar = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo: nuevo, password: 'Clave1234' }),
    })
    expect(sinAceptar.status).toBe(403)
    const acepta = await api('/api/auth/aceptar-aviso', {
      method: 'POST',
      body: JSON.stringify({ correo: nuevo, password: 'Clave1234', version: '1.0' }),
    })
    expect(acepta.status).toBe(200)
    const { status, body } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo: nuevo, password: 'Clave1234' }),
    })
    expect(status).toBe(200)
    expect((body as { usuario: { rol: string } }).usuario.rol).toBe('usuario')
  })

  it('D-01: con un correo ya registrado responde igual que con uno nuevo y no toca la cuenta', async () => {
    const nuevoOtro = `prueba.registro.otro.${Date.now()}@itsh.edu.mx`
    const alta = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre: 'Alumna Nueva', correo: nuevoOtro, password: 'Clave1234' }),
    })
    const repetido = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre: 'Intrusa', correo: nuevo, password: 'OtraClave9876' }),
    })
    expect(repetido.status).toBe(alta.status)
    expect(Object.keys((repetido.body as { usuario: object }).usuario).sort()).toEqual(
      Object.keys((alta.body as { usuario: object }).usuario).sort(),
    )
    expect(JSON.stringify(repetido.body)).not.toContain('EMAIL_TAKEN')
    // La cuenta original sigue con su contraseña; la del segundo intento no sirve.
    const original = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo: nuevo, password: 'Clave1234' }),
    })
    expect(original.status).toBe(200)
    const intrusa = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo: nuevo, password: 'OtraClave9876' }),
    })
    expect(intrusa.status).toBe(401)
    await pool.query('DELETE FROM usuario WHERE correo = ?', [nuevoOtro])
  })

  it('dos registros simultáneos del mismo correo no fallan ni duplican la cuenta', async () => {
    const simultaneo = `prueba.registro.sim.${Date.now()}@itsh.edu.mx`
    const respuestas = await Promise.all(
      [1, 2, 3].map(() =>
        api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ nombre: 'Sim', correo: simultaneo, password: 'Clave1234' }),
        }),
      ),
    )
    expect(respuestas.map((r) => r.status)).toEqual([201, 201, 201])
    const [filas] = await pool.query('SELECT COUNT(*) AS n FROM usuario WHERE correo = ?', [simultaneo])
    expect(Number((filas as Array<{ n: number }>)[0].n)).toBe(1)
    await pool.query('DELETE FROM usuario WHERE correo = ?', [simultaneo])
  })

  it('400 con datos inválidos', async () => {
    const { status } = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre: '', correo: 'no-es-correo', password: 'corta' }),
    })
    expect(status).toBe(400)
  })
})
