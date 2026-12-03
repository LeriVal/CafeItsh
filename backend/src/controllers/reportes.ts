import type { Request, Response } from 'express'
import { reporteAExcel } from '../services/reporteExcel.js'
import { reporteACsv, reporteDia } from '../services/reportes.js'

function fechaDe(req: Request): string | undefined {
  return typeof req.query.fecha === 'string' ? req.query.fecha : undefined
}

export async function getReporteDia(req: Request, res: Response): Promise<void> {
  res.json(await reporteDia(fechaDe(req)))
}

export async function getReporteDiaCsv(req: Request, res: Response): Promise<void> {
  const reporte = await reporteDia(fechaDe(req))
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="reporte-${reporte.fecha}.csv"`)
  res.send(reporteACsv(reporte))
}

export async function getReporteDiaExcel(req: Request, res: Response): Promise<void> {
  const reporte = await reporteDia(fechaDe(req))
  const libro = await reporteAExcel(reporte)
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="reporte-${reporte.fecha}.xlsx"`)
  res.send(libro)
}
