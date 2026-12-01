import type { Request, Response } from 'express'
import { AppError } from '../middlewares/errorHandler.js'
import { claveVapidPublica, guardarSuscripcion, quitarSuscripcion } from '../services/push.js'

export function getClave(_req: Request, res: Response): void {
  res.json({ clave: claveVapidPublica() })
}

export async function postSuscripcion(req: Request, res: Response): Promise<void> {
  const usuario = req.usuario
  if (!usuario) throw new AppError(401, 'UNAUTHORIZED', 'Inicia sesión para continuar')
  if (claveVapidPublica() === null) {
    throw new AppError(503, 'PUSH_NO_DISPONIBLE', 'Las notificaciones no están disponibles en este momento')
  }
  await guardarSuscripcion(usuario.id, (req.body ?? {}) as unknown)
  res.status(201).json({ ok: true })
}

export async function deleteSuscripcion(req: Request, res: Response): Promise<void> {
  const usuario = req.usuario
  if (!usuario) throw new AppError(401, 'UNAUTHORIZED', 'Inicia sesión para continuar')
  const { endpoint } = (req.body ?? {}) as { endpoint?: unknown }
  await quitarSuscripcion(usuario.id, endpoint)
  res.status(204).end()
}
