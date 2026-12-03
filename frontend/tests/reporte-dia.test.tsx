import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReporteDia from '../src/pages/reportes/ReporteDia'

const REPORTE = {
  fecha: '2026-11-30',
  ventas: { total: '95.00', pedidos: 2, ticketPromedio: '47.50' },
  porTipo: [
    { tipo: 'anticipado', pedidos: 1, total: '55.00' },
    { tipo: 'mostrador', pedidos: 1, total: '40.00' },
  ],
  porEstado: [
    { estado: 'Entregado', pedidos: 1 },
    { estado: 'Cancelado', pedidos: 1 },
  ],
  porPlatillo: [{ nombre: 'Café de olla', cantidad: 4, importe: '80.00' }],
  tiempos: { esperaPromedioMin: 5, preparacionPromedioMin: 6, totalPromedioMin: null },
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('reporte del día', () => {
  it('muestra ventas, tiempos y platillos vendidos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => REPORTE })),
    )
    render(<ReporteDia />)
    expect(await screen.findByLabelText('Ventas totales')).toHaveTextContent('$95.00')
    expect(screen.getByLabelText('Pedidos pagados')).toHaveTextContent('2')
    expect(screen.getByLabelText('Ticket promedio')).toHaveTextContent('$47.50')
    expect(screen.getByText('5 min')).toBeInTheDocument()
    expect(screen.getByText('6 min')).toBeInTheDocument()
    expect(screen.getByText('Sin datos')).toBeInTheDocument()
    expect(screen.getByText('Café de olla')).toBeInTheDocument()
    expect(screen.getByText('Anticipados (1)')).toBeInTheDocument()
  })

  it('guarda en Excel con la fecha elegida', async () => {
    const pedidos: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: unknown) => {
        const u = String(url)
        pedidos.push(u)
        if (u.includes('.xlsx')) {
          return { ok: true, status: 200, blob: async () => new Blob(['a,b']) }
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ ...REPORTE, fecha: new Date().toLocaleDateString('en-CA') }),
        }
      }),
    )
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const crear = vi.fn(() => 'blob:prueba')
    Object.defineProperty(URL, 'createObjectURL', { value: crear, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })
    render(<ReporteDia titulo="Corte del día" />)
    expect(await screen.findByRole('heading', { name: 'Corte del día' })).toBeInTheDocument()
    const guardar = screen.getByRole('button', { name: /guardar reporte/i })
    await waitFor(() => expect(guardar).toBeEnabled())
    await userEvent.click(guardar)
    await userEvent.click(screen.getByRole('button', { name: /guardar como excel/i }))
    await waitFor(() => {
      expect(pedidos.some((u) => u.includes('/api/reportes/dia.xlsx?fecha='))).toBe(true)
    })
    expect(crear).toHaveBeenCalled()
  })

  it('guarda como PDF descargando el archivo, sin abrir la impresión', async () => {
    const hoy = new Date().toLocaleDateString('en-CA')
    const pedidos: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: unknown) => {
        pedidos.push(String(url))
        return {
          ok: true,
          status: 200,
          blob: async () => new Blob(['%PDF']),
          json: async () => ({ ...REPORTE, fecha: hoy }),
        }
      }),
    )
    const imprimir = vi.fn()
    vi.stubGlobal('print', imprimir)
    let archivo = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      archivo = this.download
    })
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:prueba'), configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })
    render(<ReporteDia titulo="Corte del día" />)
    const guardar = screen.getByRole('button', { name: /guardar reporte/i })
    await waitFor(() => expect(guardar).toBeEnabled())
    await userEvent.click(guardar)
    await userEvent.click(screen.getByRole('button', { name: /guardar como pdf/i }))
    await waitFor(() => expect(archivo).toBe(`reporte-${hoy}.pdf`))
    expect(pedidos.some((u) => u.includes(`/api/reportes/dia.pdf?fecha=${hoy}&corte=1`))).toBe(true)
    expect(imprimir).not.toHaveBeenCalled()
  })

  it('muestra el error de la API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 403,
        json: async () => ({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a esta función' } }),
      })),
    )
    render(<ReporteDia />)
    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes acceso a esta función')
  })
})
