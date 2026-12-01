import { Router } from 'express'
import { deleteSuscripcion, getClave, postSuscripcion } from '../controllers/push.js'
import { asyncHandler } from '../middlewares/errorHandler.js'
import { requireAuth } from '../middlewares/requireAuth.js'
import { requireRole } from '../middlewares/requireRole.js'

export const pushRouter = Router()

// Solo los clientes reciben avisos de pedido listo.
pushRouter.use(requireAuth, requireRole('usuario'))
pushRouter.get('/clave', getClave)
pushRouter.post('/suscripcion', asyncHandler(postSuscripcion))
pushRouter.delete('/suscripcion', asyncHandler(deleteSuscripcion))
