import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../src/app.js'

let server: Server
let base = ''

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  base = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  delete process.env.RATE_LIMIT_TEST
  server.close()
})

describe('endurecimiento HTTP', () => {
  it('JSON mal formado responde 400 y no 500', async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad',
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: { code: string } }
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('no expone x-powered-by y envía cabeceras de helmet', async () => {
    const res = await fetch(`${base}/api/health`)
    expect(res.headers.get('x-powered-by')).toBeNull()
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('bloquea el login tras 10 intentos fallidos (429)', async () => {
    process.env.RATE_LIMIT_TEST = '1'
    const intento = () =>
      fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: 'nadie@itsh.edu.mx', password: 'Incorrecta123*' }),
      })
    for (let i = 0; i < 10; i += 1) {
      expect((await intento()).status).toBe(401)
    }
    const res = await intento()
    expect(res.status).toBe(429)
    const body = (await res.json()) as { error: { code: string } }
    expect(body.error.code).toBe('RATE_LIMITED')
  })
})
