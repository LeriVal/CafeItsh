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

function guardar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  // Algunos celulares leen el archivo después del clic: se libera con margen.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Descarga el reporte en Excel y dispara el guardado en el navegador. */
export async function descargarExcel(fecha: string): Promise<void> {
  guardar(await apiArchivo(`/api/reportes/dia.xlsx?fecha=${fecha}`), `reporte-${fecha}.xlsx`)
}

/** Descarga el reporte en PDF como archivo, sin abrir la vista de impresión. */
export async function descargarPdf(fecha: string, corte: boolean): Promise<void> {
  const blob = await apiArchivo(`/api/reportes/dia.pdf?fecha=${fecha}${corte ? '&corte=1' : ''}`)
  // Como "application/pdf" varios navegadores lo abren en el visor en vez de guardarlo.
  guardar(new Blob([blob], { type: 'application/octet-stream' }), `reporte-${fecha}.pdf`)
}
