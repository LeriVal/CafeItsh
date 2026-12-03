import { api, apiArchivo } from './api'

export interface ReporteDia {
  fecha: string
  ventas: { total: string; pedidos: number; ticketPromedio: string }
  porTipo: Array<{ tipo: string; pedidos: number; total: string }>
  porEstado: Array<{ estado: string; pedidos: number }>
  porPlatillo: Array<{ nombre: string; cantidad: number; importe: string }>
  tiempos: {
    esperaPromedioMin: number | null
    preparacionPromedioMin: number | null
    totalPromedioMin: number | null
  }
}

export function fetchReporte(fecha: string): Promise<ReporteDia> {
  return api<ReporteDia>(`/api/reportes/dia?fecha=${fecha}`)
}

/** Descarga el reporte en Excel y dispara el guardado en el navegador. */
export async function descargarExcel(fecha: string): Promise<void> {
  const blob = await apiArchivo(`/api/reportes/dia.xlsx?fecha=${fecha}`)
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `reporte-${fecha}.xlsx`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(url)
}
