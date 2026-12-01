import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { pool } from '../db/pool.js'
import { AppError } from '../middlewares/errorHandler.js'
import { horaMx, obtenerConfiguracion } from './configuracion.js'
import type { Configuracion } from './configuracion.js'

type Consulta = Pick<PoolConnection, 'query'>

export const ANTICIPACION_MIN_MS = 10 * 60 * 1000
const FRANJAS_A_MOSTRAR = 8

export interface Franja {
  inicio: string
  fin: string
  ocupados: number
  llena: boolean
}

export interface DisponibilidadFranjas {
  abierto: boolean
  horaCorte: string | null
  franjaMinutos: number
  cupoPorFranja: number | null
  franjas: Franja[]
}

function aMysql(d: Date): string {
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

function inicioDeFranja(instante: number, franjaMinutos: number): number {
  const ms = franjaMinutos * 60 * 1000
  return Math.floor(instante / ms) * ms
}

/** Pedidos anticipados no cancelados cuya recogida cae en [desde, hasta). */
async function recogidasEnRango(conn: Consulta, desde: number, hasta: number): Promise<number[]> {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT p.fecha_recoleccion AS recogida
     FROM pedido p JOIN estado_pedido e ON e.id = p.estado_id
     WHERE p.tipo = 'anticipado' AND e.nombre <> 'Cancelado'
       AND p.fecha_recoleccion >= ? AND p.fecha_recoleccion < ?`,
    [aMysql(new Date(desde)), aMysql(new Date(hasta))],
  )
  return (rows as Array<{ recogida: Date | string }>).map((r) =>
    r.recogida instanceof Date ? r.recogida.getTime() : Date.parse(`${String(r.recogida).replace(' ', 'T')}Z`),
  )
}

function ocupadosEn(recogidas: number[], inicio: number, franjaMs: number): number {
  return recogidas.filter((t) => t >= inicio && t < inicio + franjaMs).length
}

/** ¿Ya pasó la hora de corte de hoy? */
export function pedidosCerrados(cfg: Configuracion, ahora: Date = new Date()): boolean {
  return cfg.horaCorte !== null && horaMx(ahora) >= cfg.horaCorte
}

/**
 * Valida hora de corte y cupo para un pedido anticipado (FR-035). Debe llamarse
 * dentro de la transacción de creación; el bloqueo de la fila del cupo serializa
 * las altas para que dos pedidos simultáneos no rebasen el cupo.
 */
export async function validarCorteYCupo(conn: PoolConnection, recogida: Date): Promise<void> {
  await conn.query("SELECT valor FROM configuracion WHERE clave = 'cupo_por_franja' FOR UPDATE")
  const cfg = await obtenerConfiguracion(conn)
  if (pedidosCerrados(cfg)) {
    throw new AppError(
      409,
      'PEDIDOS_CERRADOS',
      `Los pedidos anticipados cerraron a las ${cfg.horaCorte}; puedes pedir directamente en caja`,
    )
  }
  if (cfg.cupoPorFranja === null) return
  const franjaMs = cfg.franjaMinutos * 60 * 1000
  const inicio = inicioDeFranja(recogida.getTime(), cfg.franjaMinutos)
  const enFranja = await recogidasEnRango(conn, inicio, inicio + franjaMs)
  if (enFranja.length >= cfg.cupoPorFranja) {
    // Sugiere la siguiente franja con lugar.
    const horizonte = inicio + franjaMs * 24
    const todos = await recogidasEnRango(conn, inicio, horizonte)
    let sugerida: number | null = null
    for (let i = 1; i < 24 && sugerida === null; i += 1) {
      const candidata = inicio + franjaMs * i
      if (ocupadosEn(todos, candidata, franjaMs) < cfg.cupoPorFranja) sugerida = candidata
    }
    const hora = (t: number) => horaMx(new Date(t))
    throw new AppError(
      409,
      'FRANJA_LLENA',
      `La franja de recogida de las ${hora(inicio)} a las ${hora(inicio + franjaMs)} ya está llena` +
        (sugerida !== null ? `; la siguiente con lugar es a las ${hora(sugerida)}` : '; elige otra hora'),
    )
  }
}

/** Franjas próximas con su ocupación, para que el cliente elija (FR-035). */
export async function disponibilidadFranjas(ahora: Date = new Date()): Promise<DisponibilidadFranjas> {
  const cfg = await obtenerConfiguracion()
  const franjaMs = cfg.franjaMinutos * 60 * 1000
  const primera = inicioDeFranja(ahora.getTime() + ANTICIPACION_MIN_MS, cfg.franjaMinutos) + franjaMs
  const ultima = primera + franjaMs * FRANJAS_A_MOSTRAR
  const recogidas = cfg.cupoPorFranja === null ? [] : await recogidasEnRango(pool, primera, ultima)
  const franjas: Franja[] = []
  for (let i = 0; i < FRANJAS_A_MOSTRAR; i += 1) {
    const inicio = primera + franjaMs * i
    const ocupados = ocupadosEn(recogidas, inicio, franjaMs)
    franjas.push({
      inicio: new Date(inicio).toISOString(),
      fin: new Date(inicio + franjaMs).toISOString(),
      ocupados,
      llena: cfg.cupoPorFranja !== null && ocupados >= cfg.cupoPorFranja,
    })
  }
  return {
    abierto: !pedidosCerrados(cfg, ahora),
    horaCorte: cfg.horaCorte,
    franjaMinutos: cfg.franjaMinutos,
    cupoPorFranja: cfg.cupoPorFranja,
    franjas,
  }
}
