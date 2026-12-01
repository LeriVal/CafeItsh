import { createHash, randomBytes } from 'node:crypto'
import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../db/pool.js'
import { AppError } from '../middlewares/errorHandler.js'
import { normalizeEmail, validatePassword } from '../utils/validate.js'
import { hashPassword } from './auth.js'
import { enviadorCorreo } from './correo.js'

/** Vigencia del enlace que pide el propio usuario. */
export const VIGENCIA_SOLICITUD_MIN = 30
/** Vigencia del enlace que genera un administrador para entregarlo en persona. */
export const VIGENCIA_ADMIN_MIN = 60

const MENSAJE_TOKEN_INVALIDO = 'El enlace no es válido o ya venció; solicita uno nuevo'

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function aMysql(d: Date): string {
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

function urlApp(): string {
  const primera = (process.env.APP_URL ?? process.env.FRONTEND_URL ?? 'http://localhost:5173').split(',')[0]
  return primera.trim().replace(/\/$/, '')
}

function enlaceDe(token: string): string {
  return `${urlApp()}/restablecer?token=${encodeURIComponent(token)}`
}

/** Crea un token de un solo uso, deja sin efecto los anteriores sin usar y devuelve el enlace. */
async function emitirToken(usuarioId: number, vigenciaMin: number): Promise<{ enlace: string; expiraEn: Date }> {
  const token = randomBytes(32).toString('base64url')
  const expiraEn = new Date(Date.now() + vigenciaMin * 60 * 1000)
  await pool.query('DELETE FROM restablecer_token WHERE usuario_id = ? AND usado_en IS NULL', [usuarioId])
  await pool.query(
    'INSERT INTO restablecer_token (usuario_id, token_hash, expira_en) VALUES (?, ?, ?)',
    [usuarioId, hashToken(token), aMysql(expiraEn)],
  )
  return { enlace: enlaceDe(token), expiraEn }
}

/**
 * El usuario pide recuperar su contraseña. Nunca revela si la cuenta existe y
 * nunca lanza: un fallo del correo no debe cambiar la respuesta.
 */
export async function solicitarRestablecimiento(correo: string): Promise<void> {
  try {
    const email = normalizeEmail(correo)
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre, activo FROM usuario WHERE correo = ?',
      [email],
    )
    const u = rows[0] as { id: number; nombre: string; activo: number } | undefined
    if (!u || u.activo !== 1) return
    const { enlace } = await emitirToken(u.id, VIGENCIA_SOLICITUD_MIN)
    await enviadorCorreo().enviar({
      para: email,
      asunto: 'Recupera tu contraseña — Cafetería ITSH',
      texto:
        `Hola ${u.nombre},\n\n` +
        `Recibimos una solicitud para cambiar tu contraseña. Abre este enlace en los próximos ` +
        `${VIGENCIA_SOLICITUD_MIN} minutos (sirve una sola vez):\n\n${enlace}\n\n` +
        `Si no fuiste tú, ignora este mensaje: tu contraseña no cambia.`,
    })
  } catch (err) {
    console.error('Recuperación de contraseña no procesada:', err instanceof Error ? err.message : err)
  }
}

/** El administrador genera un enlace para un usuario y se lo entrega en persona (FR-033). */
export async function enlaceParaUsuario(usuarioId: number): Promise<{ enlace: string; expiraEn: string }> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id, activo FROM usuario WHERE id = ?', [usuarioId])
  const u = rows[0] as { id: number; activo: number } | undefined
  if (!u) throw new AppError(404, 'NOT_FOUND', 'Usuario no encontrado')
  if (u.activo !== 1) throw new AppError(409, 'USUARIO_INACTIVO', 'La cuenta está deshabilitada; actívala primero')
  const { enlace, expiraEn } = await emitirToken(usuarioId, VIGENCIA_ADMIN_MIN)
  return { enlace, expiraEn: expiraEn.toISOString() }
}

/** Cambia la contraseña con un token válido y lo consume. */
export async function restablecerContrasena(token: unknown, password: unknown): Promise<void> {
  const error = validatePassword(password)
  if (error) throw new AppError(400, 'VALIDATION_ERROR', error)
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) {
    throw new AppError(400, 'TOKEN_INVALIDO', MENSAJE_TOKEN_INVALIDO)
  }
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT id, usuario_id, expira_en, usado_en FROM restablecer_token WHERE token_hash = ? FOR UPDATE`,
      [hashToken(token)],
    )
    const fila = rows[0] as
      | { id: number; usuario_id: number; expira_en: Date | string; usado_en: Date | string | null }
      | undefined
    const expira =
      fila === undefined
        ? 0
        : fila.expira_en instanceof Date
          ? fila.expira_en.getTime()
          : Date.parse(`${String(fila.expira_en).replace(' ', 'T')}Z`)
    if (!fila || fila.usado_en !== null || expira < Date.now()) {
      throw new AppError(400, 'TOKEN_INVALIDO', MENSAJE_TOKEN_INVALIDO)
    }
    const hash = await hashPassword(password as string)
    await conn.query('UPDATE usuario SET password_hash = ? WHERE id = ?', [hash, fila.usuario_id])
    await conn.query('UPDATE restablecer_token SET usado_en = ? WHERE id = ?', [aMysql(new Date()), fila.id])
    await conn.query('DELETE FROM restablecer_token WHERE usuario_id = ? AND usado_en IS NULL', [fila.usuario_id])
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}
