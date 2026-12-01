import { useEnLinea } from '../lib/pwa'
import Icon from './Icon'

/** Franja que avisa cuando el dispositivo pierde internet (FR-038). */
export default function SinConexion() {
  const enLinea = useEnLinea()
  if (enLinea) return null
  return (
    <div
      role="status"
      className="sticky top-[calc(env(safe-area-inset-top)+4.75rem)] z-20 flex md:top-0 md:z-40 items-center justify-center gap-2 bg-error px-4 py-2 text-sm font-bold text-white"
    >
      <Icon name="wifi_off" className="!text-[20px]" />
      Sin conexión: para pedir y consultar tus pedidos necesitas internet.
    </div>
  )
}
