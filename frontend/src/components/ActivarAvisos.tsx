import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../lib/api'
import { activarPush, desactivarPush, estadoPush } from '../lib/push'
import type { EstadoPush } from '../lib/push'
import Icon from './Icon'

/** Activa o desactiva el aviso de "pedido listo" fuera de la aplicación (FR-032). */
export default function ActivarAvisos() {
  const [estado, setEstado] = useState<EstadoPush | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const leer = useCallback(() => {
    estadoPush()
      .then(setEstado)
      .catch(() => setEstado('no_soportado'))
  }, [])

  useEffect(() => {
    leer()
  }, [leer])

  async function cambiar(activar: boolean) {
    setError(null)
    setBusy(true)
    try {
      if (activar) await activarPush()
      else await desactivarPush()
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'No se pudo conectar')
    } finally {
      setBusy(false)
      leer()
    }
  }

  // Sin soporte o sin saber todavía: no se muestra nada (el aviso en la app sigue funcionando).
  if (estado === null || estado === 'no_soportado') return null

  return (
    <section className="card flex flex-wrap items-center justify-between gap-3" aria-label="Avisos del pedido">
      <div className="flex items-start gap-3">
        <Icon name={estado === 'activo' ? 'notifications_active' : 'notifications'} className="text-primary" />
        <div>
          <p className="font-bold">Avisos de pedido listo</p>
          <p className="text-sm text-ink-soft">
            {estado === 'activo'
              ? 'Este dispositivo te avisará cuando tu pedido esté listo, aunque tengas la app cerrada.'
              : estado === 'ios_instalar'
                ? 'En iPhone los avisos solo funcionan con la app instalada: abre este sitio en Safari, toca el botón Compartir (o el menú ≡ junto a la dirección y elige Compartir), elige «Agregar a pantalla de inicio» y abre la app desde su icono. Después activa los avisos aquí.'
                : estado === 'bloqueado'
                  ? 'Las notificaciones están bloqueadas; actívalas en los ajustes del navegador.'
                : 'Recibe una notificación en este dispositivo cuando tu pedido esté listo.'}
          </p>
          {error && (
            <p role="alert" className="input-error">
              {error}
            </p>
          )}
        </div>
      </div>
      {estado === 'activo' ? (
        <button className="btn-secondary min-h-[44px] text-sm" type="button" disabled={busy} onClick={() => void cambiar(false)}>
          Desactivar avisos
        </button>
      ) : estado === 'inactivo' ? (
        <button className="btn-primary min-h-[44px] text-sm" type="button" disabled={busy} onClick={() => void cambiar(true)}>
          Activar avisos
        </button>
      ) : null}
    </section>
  )
}
