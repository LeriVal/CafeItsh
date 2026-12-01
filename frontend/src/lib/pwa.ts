import { useEffect, useState } from 'react'

/** Registra el service worker solo en producción (en desarrollo la caché estorbaría). */
export function registrarServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('No se pudo registrar el service worker:', err instanceof Error ? err.message : err)
    })
  })
}

interface EventoInstalacion extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function estaInstalada(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/**
 * iPhone y iPad: todos los navegadores (Safari, Chrome, Firefox…) usan el motor de Safari,
 * no ofrecen el aviso de instalación y solo admiten notificaciones push en la app ya
 * instalada en la pantalla de inicio. Hay que explicar cómo instalarla.
 */
export function esIosSinInstalar(): boolean {
  const ua = navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  return ios && !estaInstalada()
}

/** Instalar la app en el dispositivo (FR-038). */
export function useInstalarApp(): { puedeInstalar: boolean; instalar: () => Promise<void> } {
  const [evento, setEvento] = useState<EventoInstalacion | null>(null)

  useEffect(() => {
    function alOfrecer(e: Event) {
      e.preventDefault()
      setEvento(e as EventoInstalacion)
    }
    function alInstalar() {
      setEvento(null)
    }
    window.addEventListener('beforeinstallprompt', alOfrecer)
    window.addEventListener('appinstalled', alInstalar)
    return () => {
      window.removeEventListener('beforeinstallprompt', alOfrecer)
      window.removeEventListener('appinstalled', alInstalar)
    }
  }, [])

  async function instalar() {
    if (!evento) return
    await evento.prompt()
    await evento.userChoice
    setEvento(null)
  }

  return { puedeInstalar: evento !== null, instalar }
}

/** true mientras el dispositivo tiene conexión. */
export function useEnLinea(): boolean {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine)
  useEffect(() => {
    const alCambiar = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', alCambiar)
    window.addEventListener('offline', alCambiar)
    return () => {
      window.removeEventListener('online', alCambiar)
      window.removeEventListener('offline', alCambiar)
    }
  }, [])
  return enLinea
}
