import { api } from './api'

export interface Configuracion {
  horaCorte: string | null
  franjaMinutos: number
  cupoPorFranja: number | null
}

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

export const FRANJAS_VALIDAS = [5, 10, 15, 20, 30, 60]

export function fetchConfiguracion(): Promise<{ configuracion: Configuracion }> {
  return api('/api/configuracion')
}

export function guardarConfiguracion(c: Configuracion): Promise<{ configuracion: Configuracion }> {
  return api('/api/configuracion', { method: 'PUT', body: JSON.stringify(c) })
}

export function fetchFranjas(): Promise<DisponibilidadFranjas> {
  return api('/api/pedidos/franjas')
}
