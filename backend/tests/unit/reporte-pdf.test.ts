import { writeFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { reporteAPdf } from '../../src/services/reportePdf.js'

const reporte = (platillos: number) => ({
  fecha: '2030-01-15',
  ventas: { total: '950.00', pedidos: 20, ticketPromedio: '47.50' },
  porTipo: [
    { tipo: 'anticipado', pedidos: 12, total: '550.00' },
    { tipo: 'mostrador', pedidos: 8, total: '400.00' },
  ],
  porEstado: [
    { estado: 'Entregado', pedidos: 18 },
    { estado: 'En preparación', pedidos: 2 },
    { estado: 'Cancelado', pedidos: 1 },
  ],
  porPlatillo: Array.from({ length: platillos }, (_, i) => ({
    nombre: `Gordita de chicharrón ${i + 1}`,
    cantidad: platillos - i,
    importe: '80.00',
  })),
  tiempos: { esperaPromedioMin: 5, preparacionPromedioMin: 6, totalPromedioMin: null },
})

const paginas = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length

describe('reporte en PDF (FR-031)', () => {
  it('genera una hoja y continúa en otra cuando hay muchos platillos', async () => {
    const corto = await reporteAPdf(reporte(8))
    expect(corto.subarray(0, 5).toString()).toBe('%PDF-')
    expect(paginas(corto)).toBe(1)
    const largo = await reporteAPdf(reporte(11), 'Corte del día')
    expect(paginas(largo)).toBe(2)
    if (process.env.PDF_MUESTRA) await writeFile(process.env.PDF_MUESTRA, largo)
  })
})
