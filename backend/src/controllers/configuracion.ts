import type { Request, Response } from 'express'
import { guardarConfiguracion, obtenerConfiguracion } from '../services/configuracion.js'
import { disponibilidadFranjas } from '../services/franjas.js'

export async function getConfiguracion(_req: Request, res: Response): Promise<void> {
  res.json({ configuracion: await obtenerConfiguracion() })
}

export async function putConfiguracion(req: Request, res: Response): Promise<void> {
  const configuracion = await guardarConfiguracion((req.body ?? {}) as Record<string, unknown>)
  res.json({ configuracion })
}

export async function getFranjas(_req: Request, res: Response): Promise<void> {
  res.json(await disponibilidadFranjas())
}
