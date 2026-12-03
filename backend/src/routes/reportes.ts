import { Router } from 'express'
import { getReporteDia, getReporteDiaCsv, getReporteDiaExcel, getReporteDiaPdf } from '../controllers/reportes.js'
import { asyncHandler } from '../middlewares/errorHandler.js'
import { requireAuth } from '../middlewares/requireAuth.js'
import { requireRole } from '../middlewares/requireRole.js'

export const reportesRouter = Router()

reportesRouter.use(requireAuth, requireRole('administrador', 'cajero'))
reportesRouter.get('/dia', asyncHandler(getReporteDia))
reportesRouter.get('/dia.csv', asyncHandler(getReporteDiaCsv))
reportesRouter.get('/dia.pdf', asyncHandler(getReporteDiaPdf))
reportesRouter.get('/dia.xlsx', asyncHandler(getReporteDiaExcel))
