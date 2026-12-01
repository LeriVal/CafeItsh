import type { RowDataPacket } from 'mysql2/promise'
import { sendNotification } from 'web-push'
import { pool } from '../db/pool.js'
import { AppError } from '../middlewares/errorHandler.js'

/** Suscripción push tal como la entrega el navegador (PushSubscription.toJSON()). */
export interface SuscripcionPush {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export interface CargaPush {
  titulo: string
  cuerpo: string
  /** Ruta de la aplicación que se abre al tocar la notificación. */
  url: string
}

/** Resultado de un envío: `gone` = la suscripción ya no existe (404/410) y se borra. */
export type ResultadoEnvio = 'ok' | 'gone' | 'error'

export type EnviarPush = (sub: SuscripcionPush, carga: CargaPush) => Promise<ResultadoEnvio>

const MAX_ENDPOINT = 500
const MAX_CLAVE = 200

export function claveVapidPublica(): string | null {
  const publica = process.env.VAPID_PUBLIC_KEY
  return publica && process.env.VAPID_PRIVATE_KEY ? publica : null
}

/** El push solo funciona con claves VAPID configuradas; sin ellas se desactiva sin error. */
export function pushHabilitado(): boolean {
  return claveVapidPublica() !== null
}

const enviarReal: EnviarPush = async (sub, carga) => {
  const publica = process.env.VAPID_PUBLIC_KEY
  const privada = process.env.VAPID_PRIVATE_KEY
  if (!publica || !privada) return 'error'
  try {
    await sendNotification(sub, JSON.stringify(carga), {
      TTL: 60 * 60,
      vapidDetails: {
        subject: process.env.VAPID_SUBJECT ?? 'mailto:no-responder@itsh.edu.mx',
        publicKey: publica,
        privateKey: privada,
      },
    })
    return 'ok'
  } catch (err) {
    const estado = (err as { statusCode?: number }).statusCode
    return estado === 404 || estado === 410 ? 'gone' : 'error'
  }
}

let enviador: EnviarPush = enviarReal

/** Solo para pruebas: sustituye el envío real (null = volver al real). */
export function establecerEnviadorPush(nuevo: EnviarPush | null): void {
  enviador = nuevo ?? enviarReal
}

function validar(sub: unknown): SuscripcionPush {
  const s = sub as Partial<SuscripcionPush> | null
  const endpoint = s?.endpoint
  const p256dh = s?.keys?.p256dh
  const auth = s?.keys?.auth
  if (
    typeof endpoint !== 'string' ||
    !/^https:\/\//.test(endpoint) ||
    endpoint.length > MAX_ENDPOINT ||
    typeof p256dh !== 'string' ||
    p256dh.length === 0 ||
    p256dh.length > MAX_CLAVE ||
    typeof auth !== 'string' ||
    auth.length === 0 ||
    auth.length > MAX_CLAVE
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'La suscripción de notificaciones no es válida')
  }
  return { endpoint, keys: { p256dh, auth } }
}

/** Guarda (o reasigna al usuario actual) la suscripción de este dispositivo. */
export async function guardarSuscripcion(usuarioId: number, sub: unknown): Promise<void> {
  const s = validar(sub)
  await pool.query(
    `INSERT INTO push_suscripcion (usuario_id, endpoint, p256dh, auth) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE usuario_id = VALUES(usuario_id), p256dh = VALUES(p256dh), auth = VALUES(auth)`,
    [usuarioId, s.endpoint, s.keys.p256dh, s.keys.auth],
  )
}

export async function quitarSuscripcion(usuarioId: number, endpoint: unknown): Promise<void> {
  if (typeof endpoint !== 'string' || endpoint.length === 0 || endpoint.length > MAX_ENDPOINT) {
    throw new AppError(400, 'VALIDATION_ERROR', 'La suscripción de notificaciones no es válida')
  }
  await pool.query('DELETE FROM push_suscripcion WHERE usuario_id = ? AND endpoint = ?', [usuarioId, endpoint])
}

/**
 * Envía la notificación a todos los dispositivos del usuario (FR-032). Nunca
 * lanza: un fallo del push no puede afectar a la operación que lo originó.
 * Devuelve cuántas notificaciones se entregaron.
 */
export async function notificarUsuario(usuarioId: number, carga: CargaPush): Promise<number> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, endpoint, p256dh, auth FROM push_suscripcion WHERE usuario_id = ?',
      [usuarioId],
    )
    let entregadas = 0
    for (const r of rows as Array<{ id: number; endpoint: string; p256dh: string; auth: string }>) {
      const resultado = await enviador({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, carga)
      if (resultado === 'ok') entregadas += 1
      if (resultado === 'gone') await pool.query('DELETE FROM push_suscripcion WHERE id = ?', [r.id])
    }
    return entregadas
  } catch (err) {
    console.error(`Push no enviado al usuario ${usuarioId}:`, err instanceof Error ? err.message : err)
    return 0
  }
}
