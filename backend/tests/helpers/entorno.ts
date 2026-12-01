import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { app } from '../../src/app.js'
import { pool } from '../../src/db/pool.js'
import { hashPassword } from '../../src/services/auth.js'

export type Rol = 'administrador' | 'cajero' | 'cocinero' | 'usuario'

export const CLAVE = 'Clave1234'

export interface Entorno {
  base: string
  server: Server
  api: (
    path: string,
    token?: string,
    init?: RequestInit,
  ) => Promise<{ status: number; body: unknown }>
  /** Crea un usuario con el aviso aceptado y devuelve su id y token. */
  usuario: (correo: string, rol: Rol) => Promise<{ id: number; token: string }>
  cerrar: () => Promise<void>
}

/** Levanta la API en un puerto libre y entrega utilidades para las pruebas de integración. */
export async function levantar(): Promise<Entorno> {
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s))
  })
  const base = `http://localhost:${(server.address() as AddressInfo).port}`
  const correos: string[] = []

  async function api(path: string, token?: string, init?: RequestInit) {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  }

  async function usuario(correo: string, rol: Rol) {
    const hash = await hashPassword(CLAVE)
    const [ins] = await pool.query(
      `INSERT INTO usuario (nombre, correo, password_hash, activo, aviso_version, aviso_aceptado_en, rol_id)
       VALUES ('Prueba', ?, ?, TRUE, '1.0', NOW(), (SELECT id FROM rol WHERE nombre = ?))`,
      [correo, hash, rol],
    )
    correos.push(correo)
    const { body } = await api('/api/auth/login', undefined, {
      method: 'POST',
      body: JSON.stringify({ correo, password: CLAVE }),
    })
    return { id: (ins as { insertId: number }).insertId, token: (body as { token: string }).token }
  }

  async function cerrar() {
    if (correos.length > 0) {
      await pool.query('DELETE FROM usuario WHERE correo IN (?)', [correos])
    }
    await pool.end()
    server.close()
  }

  return { base, server, api, usuario, cerrar }
}
