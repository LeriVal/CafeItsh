import { api } from './api'
import { esIosSinInstalar } from './pwa'

/** Estado de las notificaciones push de este dispositivo (FR-032). */
export type EstadoPush = 'no_soportado' | 'ios_instalar' | 'bloqueado' | 'inactivo' | 'activo'

export function soportaPush(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

async function registro(): Promise<ServiceWorkerRegistration | undefined> {
  return navigator.serviceWorker.getRegistration()
}

export async function estadoPush(): Promise<EstadoPush> {
  // En iPhone/iPad solo funciona con la app instalada: se explica en vez de ocultar el aviso.
  if (esIosSinInstalar()) return 'ios_instalar'
  if (!soportaPush()) return 'no_soportado'
  if (Notification.permission === 'denied') return 'bloqueado'
  const reg = await registro()
  // Sin service worker registrado (p. ej. en desarrollo) no hay dónde recibir avisos.
  if (!reg) return 'no_soportado'
  const sub = await reg.pushManager.getSubscription()
  return sub ? 'activo' : 'inactivo'
}

/** La clave pública VAPID viene en base64 URL-safe; el navegador la pide en bytes. */
export function claveABytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const relleno = '='.repeat((4 - (base64Url.length % 4)) % 4)
  const base64 = (base64Url + relleno).replace(/-/g, '+').replace(/_/g, '/')
  const crudo = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(crudo.length))
  for (let i = 0; i < crudo.length; i += 1) bytes[i] = crudo.charCodeAt(i)
  return bytes
}

export async function activarPush(): Promise<void> {
  if (!soportaPush()) throw new Error('Tu navegador no admite notificaciones')
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') {
    throw new Error('No diste permiso para las notificaciones; puedes activarlo en los ajustes del navegador')
  }
  const { clave } = await api<{ clave: string | null }>('/api/push/clave')
  if (!clave) throw new Error('Las notificaciones no están disponibles por ahora')
  const reg = await registro()
  if (!reg) throw new Error('La app aún no está lista para recibir notificaciones; recarga e inténtalo otra vez')
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(clave) }))
  await api('/api/push/suscripcion', { method: 'POST', body: JSON.stringify(sub.toJSON()) })
}

export async function desactivarPush(): Promise<void> {
  const reg = await registro()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  const endpoint = sub.endpoint
  await sub.unsubscribe()
  await api('/api/push/suscripcion', { method: 'DELETE', body: JSON.stringify({ endpoint }) })
}
