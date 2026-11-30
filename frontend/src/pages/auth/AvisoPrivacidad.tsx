import { Link } from 'react-router-dom'
import TextoAviso from '../../components/TextoAviso'

/** Consulta pública del aviso de privacidad (sin sesión). */
export default function AvisoPrivacidad() {
  return (
    <main className="mx-auto w-full max-w-2xl p-4">
      <div className="card overflow-hidden !p-0">
        <div className="cenefa" aria-hidden="true" />
        <div className="p-6">
        <TextoAviso />
        <p className="mt-4 text-sm">
          <Link className="font-bold text-primary" to="/login">
            Volver a iniciar sesión
          </Link>
        </p>
        </div>
      </div>
    </main>
  )
}
