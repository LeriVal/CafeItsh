import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../src/db/pool.js'
import { establecerEnviadorCorreo } from '../../src/services/correo.js'
import type { EnviadorCorreo, MensajeCorreo } from '../../src/services/correo.js'
import { CLAVE, levantar } from '../helpers/entorno.js'
import type { Entorno } from '../helpers/entorno.js'

let env: Entorno
const sufijo = Date.now()
const correo = `rec.cli.${sufijo}@itsh.edu.mx`
const correoInactivo = `rec.off.${sufijo}@itsh.edu.mx`
let adminToken = ''
let clienteToken = ''
let clienteId = 0
let inactivoId = 0
const enviados: MensajeCorreo[] = []
let fallaElEnvio = false

const fake: EnviadorCorreo = {
  nombre: 'prueba',
  async enviar(m) {
    if (fallaElEnvio) return false
    enviados.push(m)
    return true
  },
}

function tokenDe(texto: string): string {
  const m = /restablecer\?token=([^\s]+)/.exec(texto)
  if (!m) throw new Error('el correo no trae enlace')
  return decodeURIComponent(m[1])
}

async function solicitar(c: string) {
  return env.api('/api/auth/olvide-contrasena', undefined, { method: 'POST', body: JSON.stringify({ correo: c }) })
}

async function restablecer(token: string, password: string) {
  return env.api('/api/auth/restablecer', undefined, { method: 'POST', body: JSON.stringify({ token, password }) })
}

async function login(c: string, password: string) {
  return env.api('/api/auth/login', undefined, { method: 'POST', body: JSON.stringify({ correo: c, password }) })
}

beforeAll(async () => {
  establecerEnviadorCorreo(fake)
  env = await levantar()
  adminToken = (await env.usuario(`rec.admin.${sufijo}@itsh.edu.mx`, 'administrador')).token
  const cli = await env.usuario(correo, 'usuario')
  clienteToken = cli.token
  clienteId = cli.id
  inactivoId = (await env.usuario(correoInactivo, 'usuario')).id
  await pool.query('UPDATE usuario SET activo = FALSE WHERE id = ?', [inactivoId])
})

afterAll(async () => {
  establecerEnviadorCorreo(null)
  await env.cerrar()
})

describe('solicitar recuperación de contraseña', () => {
  it('responde igual exista o no la cuenta y solo envía correo si existe', async () => {
    enviados.length = 0
    const existe = await solicitar(correo)
    const noExiste = await solicitar(`nadie.${sufijo}@itsh.edu.mx`)
    const inactiva = await solicitar(correoInactivo)
    expect(existe.status).toBe(202)
    expect(noExiste.status).toBe(202)
    expect(inactiva.status).toBe(202)
    expect(noExiste.body).toEqual(existe.body)
    expect(inactiva.body).toEqual(existe.body)
    expect(enviados).toHaveLength(1)
    expect(enviados[0].para).toBe(correo)
    expect(enviados[0].texto).toMatch(/30 minutos/)
  })

  it('el token no se guarda en claro', async () => {
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    const [filas] = await pool.query('SELECT token_hash FROM restablecer_token WHERE usuario_id = ?', [clienteId])
    const hashes = (filas as Array<{ token_hash: string }>).map((f) => f.token_hash)
    expect(hashes).toHaveLength(1)
    expect(hashes[0]).not.toContain(token)
    expect(hashes[0]).toMatch(/^[0-9a-f]{64}$/)
  })

  it('un fallo del envío no cambia la respuesta', async () => {
    fallaElEnvio = true
    const r = await solicitar(correo)
    fallaElEnvio = false
    expect(r.status).toBe(202)
  })

  it('un correo con formato inválido responde 400', async () => {
    const r = await solicitar('no-es-correo')
    expect(r.status).toBe(400)
  })
})

describe('restablecer la contraseña', () => {
  it('cambia la contraseña con el enlace y deja de servir la anterior', async () => {
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    const r = await restablecer(token, 'NuevaClave2026')
    expect(r.status).toBe(200)
    expect((await login(correo, CLAVE)).status).toBe(401)
    expect((await login(correo, 'NuevaClave2026')).status).toBe(200)
  })

  it('el enlace sirve una sola vez', async () => {
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    expect((await restablecer(token, 'OtraClave2026X')).status).toBe(200)
    const repetido = await restablecer(token, 'TercerClave2026')
    expect(repetido.status).toBe(400)
    expect((repetido.body as { error: { code: string } }).error.code).toBe('TOKEN_INVALIDO')
    expect((await login(correo, 'OtraClave2026X')).status).toBe(200)
  })

  it('un enlace nuevo deja sin efecto al anterior', async () => {
    enviados.length = 0
    await solicitar(correo)
    await solicitar(correo)
    const [viejo, nuevo] = enviados.map((m) => tokenDe(m.texto))
    expect((await restablecer(viejo, 'ClaveVieja2026')).status).toBe(400)
    expect((await restablecer(nuevo, 'ClaveNueva2026')).status).toBe(200)
  })

  it('un enlace vencido no sirve', async () => {
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    await pool.query(
      'UPDATE restablecer_token SET expira_en = ? WHERE usuario_id = ?',
      [new Date(Date.now() - 60_000).toISOString().slice(0, 19).replace('T', ' '), clienteId],
    )
    const r = await restablecer(token, 'ClaveTardia2026')
    expect(r.status).toBe(400)
    expect((r.body as { error: { code: string } }).error.code).toBe('TOKEN_INVALIDO')
  })

  it('valida el token y la contraseña nueva', async () => {
    expect((await restablecer('basura', 'ClaveLarga2026')).status).toBe(400)
    expect((await restablecer('x'.repeat(43), 'ClaveLarga2026')).status).toBe(400)
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    const corta = await restablecer(token, 'corta')
    expect(corta.status).toBe(400)
    expect((corta.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
    // La contraseña inválida no consume el enlace.
    expect((await restablecer(token, 'ClaveCorrecta2026')).status).toBe(200)
  })

  it('dos usos simultáneos del mismo enlace: solo uno prospera', async () => {
    enviados.length = 0
    await solicitar(correo)
    const token = tokenDe(enviados[0].texto)
    const respuestas = await Promise.all([
      restablecer(token, 'SimultaneaUno2026'),
      restablecer(token, 'SimultaneaDos2026'),
    ])
    expect(respuestas.map((r) => r.status).sort()).toEqual([200, 400])
  })
})

describe('enlace generado por el administrador', () => {
  it('genera un enlace que permite entrar con una contraseña nueva', async () => {
    const r = await env.api(`/api/usuarios/${clienteId}/restablecer`, adminToken, { method: 'POST', body: '{}' })
    expect(r.status).toBe(200)
    const { enlace, expiraEn } = r.body as { enlace: string; expiraEn: string }
    expect(enlace).toContain('/restablecer?token=')
    expect(Date.parse(expiraEn)).toBeGreaterThan(Date.now() + 30 * 60 * 1000)
    const token = tokenDe(enlace)
    expect((await restablecer(token, 'EnPersona2026')).status).toBe(200)
    expect((await login(correo, 'EnPersona2026')).status).toBe(200)
  })

  it('solo el administrador; 404 si no existe y 409 si la cuenta está deshabilitada', async () => {
    expect((await env.api(`/api/usuarios/${clienteId}/restablecer`, clienteToken, { method: 'POST', body: '{}' })).status).toBe(403)
    expect((await env.api(`/api/usuarios/${clienteId}/restablecer`, undefined, { method: 'POST', body: '{}' })).status).toBe(401)
    expect((await env.api('/api/usuarios/99999999/restablecer', adminToken, { method: 'POST', body: '{}' })).status).toBe(404)
    expect((await env.api(`/api/usuarios/${inactivoId}/restablecer`, adminToken, { method: 'POST', body: '{}' })).status).toBe(409)
  })
})
