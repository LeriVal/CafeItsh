import { useEnLinea } from '../lib/pwa'
import Icon from './Icon'

/** Franja que avisa cuando el dispositivo pierde internet (FR-038). */
export default function SinConexion() {
  const enLinea = useEnLinea()
  if (enLinea) return null
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-error px-4 py-2 text-sm font-bold text-white"
    >
      <Icon name="wifi_off" className="!text-[20px]" />
      Sin conexión: para pedir y consultar tus pedidos necesitas internet.
    </div>
  )
}
