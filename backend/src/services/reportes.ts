import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../db/pool.js'
import { AppError } from '../middlewares/errorHandler.js'
import { validateFecha } from '../utils/validate.js'
import { hoyMx } from './menu.js'

const ZONA_PLANTEL = 'America/Mexico_City'

/** Estados que cuentan como venta: el pedido ya está pagado y no se canceló. */
const ESTADOS_VENTA = ['Pagado', 'En preparación', 'Listo', 'Entregado']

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

/** Instante UTC (cadena DATETIME) en que empieza `fecha` en la hora del plantel y el del día siguiente. */
export function limitesDiaMx(fecha: string): { desde: string; hasta: string } {
  const offsetDe = (iso: string): number => {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: ZONA_PLANTEL,
      timeZoneName: 'longOffset',
    }).formatToParts(new Date(iso))
    const nombre = partes.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT'
    const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(nombre)
    if (!m) return 0
    const minutos = Number(m[2]) * 60 + Number(m[3] ?? 0)
    return (m[1] === '-' ? -1 : 1) * minutos
  }
  const aUtc = (dia: string): Date => {
    const offset = offsetDe(`${dia}T12:00:00Z`)
    return new Date(Date.parse(`${dia}T00:00:00Z`) - offset * 60 * 1000)
  }
  const siguiente = new Date(Date.parse(`${fecha}T00:00:00Z`) + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
  const fmt = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ')
  return { desde: fmt(aUtc(fecha)), hasta: fmt(aUtc(siguiente)) }
}

function dinero(valor: unknown): string {
  return Number(valor ?? 0).toFixed(2)
}

function minutos(segundos: number | null): number | null {
  if (segundos === null || !Number.isFinite(segundos)) return null
  return Math.round((segundos / 60) * 10) / 10
}

async function promedioSegundos(
  desde: string,
  hasta: string,
  de: string,
  a: string,
): Promise<number | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT AVG(TIMESTAMPDIFF(SECOND, h1.fecha, h2.fecha)) AS seg
     FROM pedido p
     JOIN pedido_estado_historial h1 ON h1.pedido_id = p.id
     JOIN estado_pedido e1 ON e1.id = h1.estado_nuevo_id AND e1.nombre = ?
     JOIN pedido_estado_historial h2 ON h2.pedido_id = p.id AND h2.estado_anterior_id = h1.estado_nuevo_id
     JOIN estado_pedido e2 ON e2.id = h2.estado_nuevo_id AND e2.nombre = ?
     WHERE p.creado_en >= ? AND p.creado_en < ?`,
    [de, a, desde, hasta],
  )
  const seg = (rows[0] as { seg: string | number | null }).seg
  return seg === null ? null : Number(seg)
}

/** Promedio entre que el pedido se crea y se entrega. */
async function promedioTotal(desde: string, hasta: string): Promise<number | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT AVG(TIMESTAMPDIFF(SECOND, p.creado_en, h.fecha)) AS seg
     FROM pedido p
     JOIN pedido_estado_historial h ON h.pedido_id = p.id
     JOIN estado_pedido e ON e.id = h.estado_nuevo_id AND e.nombre = 'Entregado'
     WHERE p.creado_en >= ? AND p.creado_en < ?`,
    [desde, hasta],
  )
  const seg = (rows[0] as { seg: string | number | null }).seg
  return seg === null ? null : Number(seg)
}

/** Reporte y corte del día (FR-031). Los pedidos cancelados y pendientes de pago no suman. */
export async function reporteDia(fechaEntrada?: unknown): Promise<ReporteDia> {
  const fecha = fechaEntrada === undefined ? hoyMx() : fechaEntrada
  const error = validateFecha(fecha)
  if (error) throw new AppError(400, 'VALIDATION_ERROR', error)
  const dia = fecha as string
  const { desde, hasta } = limitesDiaMx(dia)

  const [porEstadoTipo] = await pool.query<RowDataPacket[]>(
    `SELECT e.nombre AS estado, p.tipo, COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS total
     FROM pedido p JOIN estado_pedido e ON e.id = p.estado_id
     WHERE p.creado_en >= ? AND p.creado_en < ?
     GROUP BY e.nombre, p.tipo`,
    [desde, hasta],
  )
  const filas = porEstadoTipo as Array<{ estado: string; tipo: string; pedidos: number; total: string }>

  const estados = new Map<string, number>()
  const tipos = new Map<string, { pedidos: number; centavos: number }>()
  let ventasCentavos = 0
  let ventasPedidos = 0
  for (const f of filas) {
    estados.set(f.estado, (estados.get(f.estado) ?? 0) + Number(f.pedidos))
    if (ESTADOS_VENTA.includes(f.estado)) {
      const centavos = Math.round(Number(f.total) * 100)
      ventasCentavos += centavos
      ventasPedidos += Number(f.pedidos)
      const t = tipos.get(f.tipo) ?? { pedidos: 0, centavos: 0 }
      t.pedidos += Number(f.pedidos)
      t.centavos += centavos
      tipos.set(f.tipo, t)
    }
  }

  const [platillos] = await pool.query<RowDataPacket[]>(
    `SELECT pl.nombre, SUM(d.cantidad) AS cantidad, SUM(d.subtotal) AS importe
     FROM pedido_detalle d
     JOIN pedido p ON p.id = d.pedido_id
     JOIN estado_pedido e ON e.id = p.estado_id
     JOIN menu_dia md ON md.id = d.menu_dia_id
     JOIN platillo pl ON pl.id = md.platillo_id
     WHERE p.creado_en >= ? AND p.creado_en < ? AND e.nombre IN (?)
     GROUP BY pl.id, pl.nombre
     ORDER BY cantidad DESC, pl.nombre`,
    [desde, hasta, ESTADOS_VENTA],
  )

  const [espera, preparacion, total] = await Promise.all([
    promedioSegundos(desde, hasta, 'Pagado', 'En preparación'),
    promedioSegundos(desde, hasta, 'En preparación', 'Listo'),
    promedioTotal(desde, hasta),
  ])

  return {
    fecha: dia,
    ventas: {
      total: (ventasCentavos / 100).toFixed(2),
      pedidos: ventasPedidos,
      ticketPromedio: ventasPedidos === 0 ? '0.00' : (ventasCentavos / ventasPedidos / 100).toFixed(2),
    },
    porTipo: [...tipos.entries()].map(([tipo, v]) => ({
      tipo,
      pedidos: v.pedidos,
      total: (v.centavos / 100).toFixed(2),
    })),
    porEstado: [...estados.entries()].map(([estado, pedidos]) => ({ estado, pedidos })),
    porPlatillo: (platillos as Array<{ nombre: string; cantidad: string; importe: string }>).map((p) => ({
      nombre: p.nombre,
      cantidad: Number(p.cantidad),
      importe: dinero(p.importe),
    })),
    tiempos: {
      esperaPromedioMin: minutos(espera),
      preparacionPromedioMin: minutos(preparacion),
      totalPromedioMin: minutos(total),
    },
  }
}

function celda(valor: string | number): string {
  const texto = String(valor)
  return /[",\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

/** CSV del reporte con BOM para que Excel respete los acentos. */
export function reporteACsv(r: ReporteDia): string {
  const fila = (...c: Array<string | number>) => c.map(celda).join(',')
  const sinDato = (n: number | null) => (n === null ? '' : n)
  const lineas = [
    fila('Reporte del día', r.fecha),
    fila('Ventas totales', r.ventas.total),
    fila('Pedidos pagados', r.ventas.pedidos),
    fila('Ticket promedio', r.ventas.ticketPromedio),
    fila('Espera promedio en cola (min)', sinDato(r.tiempos.esperaPromedioMin)),
    fila('Preparación promedio (min)', sinDato(r.tiempos.preparacionPromedioMin)),
    fila('Pedido a entrega promedio (min)', sinDato(r.tiempos.totalPromedioMin)),
    '',
    fila('Tipo', 'Pedidos', 'Total'),
    ...r.porTipo.map((t) => fila(t.tipo, t.pedidos, t.total)),
    '',
    fila('Estado', 'Pedidos'),
    ...r.porEstado.map((e) => fila(e.estado, e.pedidos)),
    '',
    fila('Platillo', 'Cantidad', 'Importe'),
    ...r.porPlatillo.map((p) => fila(p.nombre, p.cantidad, p.importe)),
  ]
  return `﻿${lineas.join('\r\n')}\r\n`
}
