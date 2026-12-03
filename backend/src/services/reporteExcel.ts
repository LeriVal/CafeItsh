import ExcelJS from 'exceljs'
import type { ReporteDia } from './reportes.js'

/** Paleta café de la marca (docs/DESIGN.md), en ARGB. */
const CAFE_OSCURO = 'FF2A190E'
const CAFE = 'FF6B3E22'
const CARAMELO = 'FF8A5230'
const CREMA = 'FFF7F1EA'
const CREMA_FUERTE = 'FFF4E5D6'
const MAIZ = 'FFF5B91E'
const BLANCO = 'FFFFFFFF'
const BORDE = 'FFD9C3A8'

const DINERO = '"$"#,##0.00'
const NOMBRE_TIPO: Record<string, string> = { anticipado: 'Anticipados', mostrador: 'Mostrador' }

type Valor = string | number | { formula: string; result: number }

function relleno(argb: string): ExcelJS.Fill {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb } }
}

function bordes(argb = BORDE): Partial<ExcelJS.Borders> {
  const linea: Partial<ExcelJS.Border> = { style: 'thin', color: { argb } }
  return { top: linea, left: linea, bottom: linea, right: linea }
}

function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(`${fecha}T12:00:00Z`),
  )
}

function franja(
  hoja: ExcelJS.Worksheet,
  fila: number,
  texto: string,
  opciones: { fondo: string; color: string; tamano: number; alto: number },
): void {
  hoja.mergeCells(fila, 1, fila, 4)
  const celda = hoja.getCell(fila, 1)
  celda.value = texto
  celda.font = { name: 'Calibri', bold: true, size: opciones.tamano, color: { argb: opciones.color } }
  celda.fill = relleno(opciones.fondo)
  celda.alignment = { vertical: 'middle', horizontal: 'center' }
  hoja.getRow(fila).height = opciones.alto
}

/** Tabla café: título, encabezado oscuro, filas alternadas y total opcional. Devuelve la siguiente fila libre. */
function tabla(
  hoja: ExcelJS.Worksheet,
  inicio: number,
  titulo: string,
  encabezados: string[],
  filas: Valor[][],
  formatos: Array<string | undefined>,
  total?: Valor[],
): number {
  franja(hoja, inicio, titulo, { fondo: CARAMELO, color: BLANCO, tamano: 13, alto: 22 })
  const pintar = (numero: number, valores: Valor[], estilo: 'encabezado' | 'par' | 'impar' | 'total') => {
    const fila = hoja.getRow(numero)
    fila.height = 20
    // Las tablas de menos de cuatro columnas extienden la primera para llenar el ancho.
    const extra = 4 - encabezados.length
    if (extra > 0) hoja.mergeCells(numero, 1, numero, 1 + extra)
    valores.forEach((valor, i) => {
      const celda = fila.getCell(i === 0 ? 1 : i + 1 + Math.max(extra, 0))
      celda.value = valor
      celda.border = bordes()
      celda.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'right', indent: 1 }
      if (estilo === 'encabezado') {
        celda.fill = relleno(CAFE_OSCURO)
        celda.font = { bold: true, color: { argb: MAIZ } }
      } else {
        const formato = formatos[i]
        if (formato) celda.numFmt = formato
        celda.fill = relleno(estilo === 'total' ? CAFE : estilo === 'par' ? CREMA_FUERTE : CREMA)
        celda.font = { bold: estilo === 'total', color: { argb: estilo === 'total' ? BLANCO : CAFE_OSCURO } }
      }
    })
  }
  pintar(inicio + 1, encabezados, 'encabezado')
  if (filas.length === 0) {
    hoja.mergeCells(inicio + 2, 1, inicio + 2, 4)
    const celda = hoja.getCell(inicio + 2, 1)
    celda.value = 'Sin datos este día'
    celda.fill = relleno(CREMA)
    celda.border = bordes()
    celda.alignment = { horizontal: 'center' }
    return inicio + 4
  }
  filas.forEach((valores, i) => pintar(inicio + 2 + i, valores, i % 2 === 0 ? 'impar' : 'par'))
  let siguiente = inicio + 2 + filas.length
  if (total) {
    pintar(siguiente, total, 'total')
    siguiente += 1
  }
  return siguiente + 1
}

function suma(columna: string, primera: number, cuantas: number, resultado: number): Valor {
  return { formula: `SUM(${columna}${primera}:${columna}${primera + cuantas - 1})`, result: resultado }
}

/** Libro de Excel del reporte del día con tablas en tonos café (FR-031). */
export async function reporteAExcel(r: ReporteDia): Promise<Buffer> {
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Cafetería ITSH'
  const hoja = libro.addWorksheet('Reporte del día', {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 1 as ExcelJS.PaperSize, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    properties: { tabColor: { argb: CARAMELO } },
  })
  hoja.columns = [{ width: 34 }, { width: 18 }, { width: 18 }, { width: 18 }]

  franja(hoja, 1, '☕  CAFETERÍA ITSH', { fondo: CAFE_OSCURO, color: BLANCO, tamano: 22, alto: 40 })
  franja(hoja, 2, `Reporte del día · ${fechaLarga(r.fecha)}`, {
    fondo: CAFE_OSCURO,
    color: MAIZ,
    tamano: 12,
    alto: 22,
  })

  let fila = tabla(
    hoja,
    4,
    'Resumen de ventas',
    ['Concepto', 'Valor'],
    [
      ['Ventas del día', Number(r.ventas.total)],
      ['Pedidos pagados', r.ventas.pedidos],
      ['Ticket promedio', Number(r.ventas.ticketPromedio)],
    ],
    [],
  )
  hoja.getCell(6, 4).numFmt = DINERO
  hoja.getCell(8, 4).numFmt = DINERO

  const totalPlatillos = r.porPlatillo.reduce((a, p) => a + Number(p.importe), 0)
  const unidades = r.porPlatillo.reduce((a, p) => a + p.cantidad, 0)
  const primera = fila + 2
  const filaTotal = primera + r.porPlatillo.length
  fila = tabla(
    hoja,
    fila,
    'Platillos vendidos',
    ['Platillo', 'Cantidad', 'Importe', '% de ventas'],
    r.porPlatillo.map((p, i) => [
      p.nombre,
      p.cantidad,
      Number(p.importe),
      {
        formula: `IF($C$${filaTotal}=0,0,C${primera + i}/$C$${filaTotal})`,
        result: totalPlatillos === 0 ? 0 : Number(p.importe) / totalPlatillos,
      },
    ]),
    [undefined, '#,##0', DINERO, '0.0%'],
    r.porPlatillo.length
      ? [
          'TOTAL',
          suma('B', primera, r.porPlatillo.length, unidades),
          suma('C', primera, r.porPlatillo.length, totalPlatillos),
          suma('D', primera, r.porPlatillo.length, totalPlatillos === 0 ? 0 : 1),
        ]
      : undefined,
  )

  fila = tabla(
    hoja,
    fila,
    'Ventas por tipo de pedido',
    ['Tipo', 'Pedidos', 'Total'],
    r.porTipo.map((t) => [NOMBRE_TIPO[t.tipo] ?? t.tipo, t.pedidos, Number(t.total)]),
    [undefined, '#,##0', DINERO],
  )

  fila = tabla(
    hoja,
    fila,
    'Pedidos por estado',
    ['Estado', 'Pedidos'],
    r.porEstado.map((e) => [e.estado, e.pedidos]),
    [undefined, '#,##0'],
  )

  const tiempo = (n: number | null): Valor => (n === null ? 'Sin datos' : n)
  tabla(
    hoja,
    fila,
    'Tiempos promedio',
    ['Etapa', 'Minutos'],
    [
      ['Espera en cola', tiempo(r.tiempos.esperaPromedioMin)],
      ['Preparación', tiempo(r.tiempos.preparacionPromedioMin)],
      ['Del pedido a la entrega', tiempo(r.tiempos.totalPromedioMin)],
    ],
    [undefined, '0.0'],
  )

  return Buffer.from(await libro.xlsx.writeBuffer())
}
