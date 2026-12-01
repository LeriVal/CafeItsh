import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db/pool.js'
import type { AuthClaims, RolNombre, UsuarioPublico } from '../types.js'
import { AppError } from '../middlewares/errorHandler.js'
import { AVISO_VERSION } from '../avisoPrivacidad.js'
import { normalizeEmail } from '../utils/validate.js'

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres (ver backend/.env.example)')
  }
  return secret
}

function jwtExpiresIn(): string {
  return process.env.JWT_EXPIRES_IN ?? '8h'
}

function bcryptCost(): number {
  const raw = Number(process.env.BCRYPT_COST ?? 10)
  return Number.isInteger(raw) && raw >= 4 && raw <= 14 ? raw : 10
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, bcryptCost())
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function signToken(claims: AuthClaims): string {
  return jwt.sign({ sub: claims.sub, rol: claims.rol }, jwtSecret(), {
    expiresIn: jwtExpiresIn(),
  } as jwt.SignOptions)
}

export function verifyToken(token: string): AuthClaims {
  const payload = jwt.verify(token, jwtSecret()) as Record<string, unknown>
  if (typeof payload.sub !== 'number' || typeof payload.rol !== 'string') {
    throw new Error('Token sin claims válidos')
  }
  return { sub: payload.sub, rol: payload.rol as AuthClaims['rol'] }
}

interface LoginRow {
  id: number
  nombre: string
  correo: string
  password_hash: string
  activo: number
  rol: RolNombre
  aviso_version: string | null
}

const INVALID_CREDENTIALS = 'Correo o contraseña inválidos'

/**
 * Registra un cliente (alumno/docente). El rol siempre es `usuario`;
 * cualquier rol incluido en la petición se ignora.
 *
 * FR-037 (D-01): la respuesta es idéntica si el correo es nuevo o ya existe, para
 * no revelar qué cuentas existen. Si ya existía no se toca nada; quien ya tiene
 * cuenta no podrá iniciar sesión con la contraseña nueva y la pantalla le ofrece
 * iniciar sesión o recuperarla. Por eso la respuesta no incluye el id.
 */
export async function register(
  nombre: string,
  correo: string,
  password: string,
  rolSolicitado?: unknown,
): Promise<Omit<UsuarioPublico, 'id'>> {
  if (rolSolicitado !== undefined && rolSolicitado !== 'usuario') {
    console.warn('Intento de registro con rol no permitido; se fuerza rol usuario')
  }
  const email = normalizeEmail(correo)
  const respuesta = { nombre: nombre.trim(), correo: email, rol: 'usuario' as const, activo: true }
  // Se calcula el hash siempre: así el tiempo de respuesta tampoco delata si el correo existía.
  const passwordHash = await hashPassword(password)
  const [existing] = await pool.query('SELECT id FROM usuario WHERE correo = ?', [email])
  if ((existing as unknown[]).length > 0) {
    return respuesta
  }
  try {
    await pool.query(
      `INSERT INTO usuario (nombre, correo, password_hash, activo, rol_id)
       VALUES (?, ?, ?, TRUE, (SELECT id FROM rol WHERE nombre = 'usuario'))`,
      [nombre.trim(), email, passwordHash],
    )
  } catch (err) {
    // Dos registros simultáneos del mismo correo: el segundo se trata como "ya existía".
    if ((err as { code?: string }).code !== 'ER_DUP_ENTRY') throw err
  }
  return respuesta
}

/** Valida correo/contraseña y cuenta activa; mismo error en cualquier fallo. */
async function autenticar(correo: string, password: string): Promise<LoginRow> {
  const [rows] = await pool.query(
    `SELECT u.id, u.nombre, u.correo, u.password_hash, u.activo, u.aviso_version, r.nombre AS rol
     FROM usuario u JOIN rol r ON r.id = u.rol_id
     WHERE u.correo = ?`,
    [normalizeEmail(correo)],
  )
  const found = (rows as LoginRow[])[0]
  if (!found || found.activo !== 1) {
    throw new AppError(401, 'INVALID_CREDENTIALS', INVALID_CREDENTIALS)
  }
  if (!(await comparePassword(password, found.password_hash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', INVALID_CREDENTIALS)
  }
  return found
}

function emitirSesion(found: LoginRow): { token: string; usuario: UsuarioPublico } {
  const usuario: UsuarioPublico = {
    id: found.id,
    nombre: found.nombre,
    correo: found.correo,
    rol: found.rol,
    activo: true,
  }
  return { token: signToken({ sub: usuario.id, rol: usuario.rol }), usuario }
}

/**
 * Autentica por correo/contraseña. El mensaje de error es idéntico para
 * cuenta inexistente, contraseña errónea o cuenta deshabilitada. Con
 * credenciales correctas pero sin aceptar el aviso de privacidad vigente no
 * hay sesión: responde 403 AVISO_PENDIENTE.
 */
export async function login(
  correo: string,
  password: string,
): Promise<{ token: string; usuario: UsuarioPublico }> {
  const found = await autenticar(correo, password)
  if (found.aviso_version !== AVISO_VERSION) {
    throw new AppError(
      403,
      'AVISO_PENDIENTE',
      'Debes aceptar el aviso de privacidad para iniciar sesión',
    )
  }
  return emitirSesion(found)
}

/** Registra la aceptación del aviso vigente y abre la sesión. */
export async function aceptarAviso(
  correo: string,
  password: string,
  version: unknown,
): Promise<{ token: string; usuario: UsuarioPublico }> {
  const found = await autenticar(correo, password)
  if (version !== AVISO_VERSION) {
    throw new AppError(400, 'VALIDATION_ERROR', 'La versión del aviso de privacidad no es la vigente')
  }
  await pool.query('UPDATE usuario SET aviso_version = ?, aviso_aceptado_en = NOW() WHERE id = ?', [
    AVISO_VERSION,
    found.id,
  ])
  return emitirSesion({ ...found, aviso_version: AVISO_VERSION })
}

/**
 * El usuario rechaza el aviso: si es una cuenta de cliente que nunca lo
 * aceptó y no tiene historial, se elimina (no se crea la cuenta). Las demás
 * cuentas se conservan, pero siguen sin poder iniciar sesión.
 */
export async function rechazarAviso(correo: string, password: string): Promise<void> {
  const found = await autenticar(correo, password)
  if (found.rol !== 'usuario' || found.aviso_version !== null) return
  try {
    await pool.query('DELETE FROM usuario WHERE id = ? AND aviso_version IS NULL', [found.id])
  } catch (err) {
    // ER_ROW_IS_REFERENCED: tiene historial; se conserva sin acceso.
    if ((err as { code?: string }).code !== 'ER_ROW_IS_REFERENCED_2') throw err
  }
}
