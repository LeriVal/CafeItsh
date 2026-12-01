import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { pool } from '../db/pool.js'
import { AppError } from '../middlewares/errorHandler.js'

/** Configuración de pedidos anticipados (FR-035). `null` = sin límite. */
export interface Configuracion {
  /** Hora local del plantel (HH:MM) a partir de la cual ya no se aceptan pedidos anticipados. */
  horaCorte: string | null
  /** Tamaño de cada franja de recogida, en minutos. */
  franjaMinutos: number
  /** Máximo de pedidos anticipados por franja. */
  cupoPorFranja: number | null
}

export const FRANJAS_VALIDAS = [5, 10, 15, 20, 30, 60]
const FRANJA_POR_DEFECTO = 15
const MAX_CUPO = 500
const ZONA_PLANTEL = 'America/Mexico_City'

const CLAVE_CORTE = 'pedidos_hora_corte'
const CLAVE_FRANJA = 'franja_minutos'
export const CLAVE_CUPO = 'cupo_por_franja'

type Consulta = Pick<PoolConnection, 'query'>

/** Hora actual del plantel en formato HH:MM (24 h). */
export function horaMx(fecha: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA_PLANTEL,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(fecha)
}

export async function obtenerConfiguracion(conn: Consulta = pool): Promise<Configuracion> {
  const [rows] = await conn.query<RowDataPacket[]>('SELECT clave, valor FROM configuracion')
  const mapa = new Map((rows as Array<{ clave: string; valor: string }>).map((r) => [r.clave, r.valor]))
  const franja = Number(mapa.get(CLAVE_FRANJA))
  const cupo = Number(mapa.get(CLAVE_CUPO))
  return {
    horaCorte: mapa.get(CLAVE_CORTE) ?? null,
    franjaMinutos: FRANJAS_VALIDAS.includes(franja) ? franja : FRANJA_POR_DEFECTO,
    cupoPorFranja: Number.isInteger(cupo) && cupo > 0 ? cupo : null,
  }
}

function validar(input: Record<string, unknown>): Configuracion {
  const { horaCorte, franjaMinutos, cupoPorFranja } = input
  if (horaCorte !== null && horaCorte !== undefined && horaCorte !== '') {
    if (typeof horaCorte !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(horaCorte)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'La hora de corte debe tener el formato HH:MM (24 horas)')
    }
  }
  const franja = franjaMinutos === undefined ? FRANJA_POR_DEFECTO : franjaMinutos
  if (typeof franja !== 'number' || !FRANJAS_VALIDAS.includes(franja)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `La franja debe ser de ${FRANJAS_VALIDAS.join(', ')} minutos`,
    )
  }
  if (cupoPorFranja !== null && cupoPorFranja !== undefined) {
    if (
      typeof cupoPorFranja !== 'number' ||
      !Number.isInteger(cupoPorFranja) ||
      cupoPorFranja < 1 ||
      cupoPorFranja > MAX_CUPO
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', `El cupo debe ser un entero entre 1 y ${MAX_CUPO}`)
    }
  }
  return {
    horaCorte: typeof horaCorte === 'string' && horaCorte !== '' ? horaCorte : null,
    franjaMinutos: franja,
    cupoPorFranja: typeof cupoPorFranja === 'number' ? cupoPorFranja : null,
  }
}

async function fijar(clave: string, valor: string | number | null): Promise<void> {
  if (valor === null) {
    await pool.query('DELETE FROM configuracion WHERE clave = ?', [clave])
    return
  }
  await pool.query(
    'INSERT INTO configuracion (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)',
    [clave, String(valor)],
  )
}

export async function guardarConfiguracion(input: Record<string, unknown>): Promise<Configuracion> {
  const cfg = validar(input)
  await fijar(CLAVE_CORTE, cfg.horaCorte)
  await fijar(CLAVE_FRANJA, cfg.franjaMinutos)
  await fijar(CLAVE_CUPO, cfg.cupoPorFranja)
  return obtenerConfiguracion()
}
