import { esIosSinInstalar, useInstalarApp } from '../lib/pwa'
import Icon from './Icon'

/** Botón para instalar la app (o la indicación para iPhone) en el menú lateral. */
export default function InstalarApp({ compacto = false }: { compacto?: boolean }) {
  const { puedeInstalar, instalar } = useInstalarApp()
  const ios = esIosSinInstalar()
  if (!puedeInstalar && !ios) return null

  if (puedeInstalar) {
    return (
      <button
        type="button"
        onClick={() => void instalar()}
        title="Instalar app"
        className="mx-3 mb-2 inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 font-bold text-white transition duration-150 hover:bg-white/20"
      >
        <Icon name="install_mobile" />
        <span className={compacto ? 'md:sr-only' : ''}>Instalar app</span>
      </button>
    )
  }
  return (
    <p className={`mx-4 mb-3 text-xs text-white/70 ${compacto ? 'md:hidden' : ''}`}>
      Para instalar la app en tu iPhone: ábrela en Safari, toca Compartir (o el menú ≡ junto a la dirección y elige Compartir) y luego «Agregar a pantalla de inicio».
    </p>
  )
}
