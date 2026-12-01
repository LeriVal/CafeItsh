import { Router } from 'express'
import { getConfiguracion, putConfiguracion } from '../controllers/configuracion.js'
import { asyncHandler } from '../middlewares/errorHandler.js'
import { requireAuth } from '../middlewares/requireAuth.js'
import { requireRole } from '../middlewares/requireRole.js'

export const configuracionRouter = Router()

configuracionRouter.use(requireAuth, requireRole('administrador'))
configuracionRouter.get('/', asyncHandler(getConfiguracion))
configuracionRouter.put('/', asyncHandler(putConfiguracion))
