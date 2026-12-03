import path from 'node:path'
import PDFDocument from 'pdfkit'
import type { ReporteDia } from './reportes.js'

/** Paleta café de la marca (docs/DESIGN.md). */
const CAFE_OSCURO = '#2a190e'
const CAFE = '#6b3e22'
const CARAMELO = '#8a5230'
const CREMA = '#fffcf7'
const CREMA_FUERTE = '#f4e5d6'
const MAIZ = '#f5b91e'
const BLANCO = '#ffffff'

const ANCHO = 612
const ALTO = 792
const MARGEN = 40
const UTIL = ANCHO - MARGEN * 2
const EN_PRIMERA = 8
const POR_PAGINA = 22
const NOMBRE_TIPO: Record<string, string> = { anticipado: 'Anticipados', mostrador: 'Mostrador' }

// El servidor y las pruebas arrancan desde backend/; la imagen la genera
// frontend/scripts/generar-fondo-reporte.mjs.
const FONDO = path.resolve('assets', 'fondo-reporte.jpg')

type Doc = PDFKit.PDFDocument
type Platillos = ReporteDia['porPlatillo']

function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(`${fecha}T12:00:00Z`),
  )
}

function texto(
  doc: Doc,
  valor: string,
  x: number,
  y: number,
  ancho: number,
  { tamano = 10, color = CAFE_OSCURO, negrita = false, alinear = 'left' as 'left' | 'center' | 'right' } = {},
): void {
  doc
    .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
    .fontSize(tamano)
    .fillColor(color)
    .text(valor, x, y, { width: ancho, height: tamano * 1.3, align: alinear, ellipsis: true })
}

function caja(doc: Doc, x: number, y: number, ancho: number, alto: number, color = CREMA, opacidad = 0.95): void {
  doc.save().fillOpacity(opacidad).roundedRect(x, y, ancho, alto, 12).fill(color).restore()
}

function encabezado(doc: Doc, titulo: string, fecha: string): void {
  doc.image(FONDO, 0, 0, { width: ANCHO, height: ALTO })
  caja(doc, 106, 24, 400, 78, CAFE_OSCURO, 0.93)
  doc.roundedRect(106, 24, 400, 78, 12).lineWidth(1.5).stroke(MAIZ)
  texto(doc, 'CAFETERÍA ITSH', 106, 34, 400, { tamano: 9, color: MAIZ, negrita: true, alinear: 'center' })
  texto(doc, titulo, 106, 50, 400, { tamano: 21, color: BLANCO, negrita: true, alinear: 'center' })
  texto(doc, fechaLarga(fecha), 106, 80, 400, { tamano: 10, color: '#fbead2', alinear: 'center' })
}

function tablaPlatillos(doc: Doc, y: number, titulo: string, filas: Platillos, maximo: number): number {
  const alto = 58 + Math.max(filas.length, 1) * 20
  caja(doc, MARGEN, y, UTIL, alto)
  const x = MARGEN + 12
  const ancho = UTIL - 24
  texto(doc, titulo, x, y + 10, ancho, { tamano: 12, color: CAFE, negrita: true })
  if (filas.length === 0) {
    texto(doc, 'Sin ventas este día.', x, y + 36, ancho)
    return y + alto
  }
  doc.rect(x, y + 28, ancho, 20).fill(CAFE_OSCURO)
  const cabeza = { color: BLANCO, negrita: true }
  texto(doc, 'Platillo', x + 8, y + 34, 220, cabeza)
  texto(doc, 'Cantidad', x + 232, y + 34, 60, { ...cabeza, alinear: 'right' })
  texto(doc, 'Importe', x + 300, y + 34, 70, { ...cabeza, alinear: 'right' })
  filas.forEach((p, i) => {
    const fila = y + 48 + i * 20
    if (i % 2 === 1) doc.rect(x, fila, ancho, 20).fill(CREMA_FUERTE)
    texto(doc, p.nombre, x + 8, fila + 6, 220, { negrita: true })
    texto(doc, String(p.cantidad), x + 232, fila + 6, 60, { alinear: 'right' })
    texto(doc, `$${p.importe}`, x + 300, fila + 6, 70, { alinear: 'right' })
    const barra = maximo === 0 ? 0 : (p.cantidad / maximo) * (ancho - 392)
    if (barra > 0) doc.roundedRect(x + 386, fila + 6, barra, 8, 4).fill(CARAMELO)
  })
  return y + alto
}

function lista(
  doc: Doc,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  titulo: string,
  filas: Array<[string, string]>,
  vacio: string,
): void {
  caja(doc, x, y, ancho, alto)
  texto(doc, titulo, x + 12, y + 10, ancho - 24, { tamano: 12, color: CAFE, negrita: true })
  if (filas.length === 0) texto(doc, vacio, x + 12, y + 32, ancho - 24)
  filas.forEach(([nombre, valor], i) => {
    texto(doc, nombre, x + 12, y + 32 + i * 16, ancho - 100)
    texto(doc, valor, x + ancho - 92, y + 32 + i * 16, 80, { negrita: true, alinear: 'right' })
  })
}

/** PDF carta del reporte del día sobre la ilustración de la cafetería (FR-031). */
export function reporteAPdf(r: ReporteDia, titulo = 'Reporte del día'): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'LETTER', margin: 0, info: { Title: `${titulo} ${r.fecha}` } })
  const partes: Buffer[] = []
  const listo = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (parte: Buffer) => partes.push(parte))
    doc.on('end', () => resolve(Buffer.concat(partes)))
    doc.on('error', reject)
  })

  encabezado(doc, titulo, r.fecha)

  const cifras: Array<[string, string]> = [
    ['Ventas del día', `$${r.ventas.total}`],
    ['Pedidos pagados', String(r.ventas.pedidos)],
    ['Ticket promedio', `$${r.ventas.ticketPromedio}`],
  ]
  const anchoCifra = (UTIL - 20) / 3
  cifras.forEach(([nombre, valor], i) => {
    const x = MARGEN + i * (anchoCifra + 10)
    caja(doc, x, 114, anchoCifra, 60)
    doc.rect(x + 12, 170, anchoCifra - 24, 4).fill(MAIZ)
    texto(doc, valor, x, 124, anchoCifra, { tamano: 20, negrita: true, alinear: 'center' })
    texto(doc, nombre, x, 152, anchoCifra, { tamano: 9, color: CARAMELO, negrita: true, alinear: 'center' })
  })

  const maximo = Math.max(0, ...r.porPlatillo.map((p) => p.cantidad))
  let y = tablaPlatillos(doc, 186, 'Platillos vendidos', r.porPlatillo.slice(0, EN_PRIMERA), maximo) + 12

  const mitad = (UTIL - 12) / 2
  const alto = 42 + Math.max(r.porTipo.length, r.porEstado.length, 1) * 16
  lista(
    doc, MARGEN, y, mitad, alto, 'Por tipo de pedido',
    r.porTipo.map((t) => [`${NOMBRE_TIPO[t.tipo] ?? t.tipo} (${t.pedidos})`, `$${t.total}`]),
    'Sin ventas este día.',
  )
  lista(
    doc, MARGEN + mitad + 12, y, mitad, alto, 'Pedidos por estado',
    r.porEstado.map((e) => [e.estado, String(e.pedidos)]),
    'Sin pedidos este día.',
  )
  y += alto + 12

  const minutos = (n: number | null) => (n === null ? 'Sin datos' : `${n} min`)
  lista(
    doc, MARGEN, y, UTIL, 90, 'Tiempos promedio',
    [
      ['Espera en cola', minutos(r.tiempos.esperaPromedioMin)],
      ['Preparación', minutos(r.tiempos.preparacionPromedioMin)],
      ['Del pedido a la entrega', minutos(r.tiempos.totalPromedioMin)],
    ],
    '',
  )

  for (let i = EN_PRIMERA; i < r.porPlatillo.length; i += POR_PAGINA) {
    doc.addPage()
    encabezado(doc, titulo, r.fecha)
    tablaPlatillos(doc, 114, 'Platillos vendidos (continuación)', r.porPlatillo.slice(i, i + POR_PAGINA), maximo)
  }

  doc.end()
  return listo
}
