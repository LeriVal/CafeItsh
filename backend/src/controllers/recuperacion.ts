import type { Request, Response } from 'express'
import { AppError } from '../middlewares/errorHandler.js'
import { enlaceParaUsuario, restablecerContrasena, solicitarRestablecimiento } from '../services/recuperacion.js'
import { validateEmail } from '../utils/validate.js'

const MENSAJE_SOLICITUD =
  'Si el correo corresponde a una cuenta, te enviamos un enlace para cambiar tu contraseña. Revisa tu bandeja; si no llega, pide ayuda en caja.'

export async function postOlvideContrasena(req: Request, res: Response): Promise<void> {
  const { correo } = (req.body ?? {}) as { correo?: unknown }
  const error = validateEmail(correo)
  if (error) throw new AppError(400, 'VALIDATION_ERROR', error)
  await solicitarRestablecimiento(correo as string)
  res.status(202).json({ mensaje: MENSAJE_SOLICITUD })
}

export async function postRestablecer(req: Request, res: Response): Promise<void> {
  const { token, password } = (req.body ?? {}) as { token?: unknown; password?: unknown }
  await restablecerContrasena(token, password)
  res.json({ mensaje: 'Tu contraseña se cambió; ya puedes iniciar sesión' })
}

export async function postEnlaceUsuario(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new AppError(404, 'NOT_FOUND', 'Usuario no encontrado')
  res.json(await enlaceParaUsuario(id))
}
