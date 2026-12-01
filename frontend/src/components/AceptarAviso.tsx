import { useState } from 'react'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Usuario } from '../lib/auth'
import TextoAviso from './TextoAviso'

interface Props {
  correo: string
  password: string
  /** Sesión abierta tras aceptar. */
  onAceptado: (usuario: Usuario) => void
  /** El usuario no acepta; la cuenta nueva se descarta. */
  onRechazado: () => void
  /**
   * Mensaje a mostrar si las credenciales no sirven (p. ej. el correo ya tenía cuenta con
   * otra contraseña). El registro no revela que la cuenta existe (FR-037).
   */
  mensajeCredenciales?: string
  /** Salida cuando las credenciales no sirven y no hay nada que aceptar. */
  onVolver?: () => void
}

/** Pantalla de aceptación obligatoria del aviso de privacidad. */
export default function AceptarAviso({
  correo,
  password,
  onAceptado,
  onRechazado,
  mensajeCredenciales,
  onVolver,
}: Props) {
  const { aceptarAviso, rechazarAviso } = useAuth()
  const [acepto, setAcepto] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sinAcceso, setSinAcceso] = useState(false)

  async function aceptar() {
    setError(null)
    setBusy(true)
    try {
      onAceptado(await aceptarAviso(correo, password))
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS' && mensajeCredenciales) {
        setSinAcceso(true)
        setError(mensajeCredenciales)
      } else {
        setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
      }
      setBusy(false)
    }
  }

  async function rechazar() {
    setError(null)
    setBusy(true)
    try {
      await rechazarAviso(correo, password)
      onRechazado()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center p-4">
      <div className="card overflow-hidden !p-0">
        <div className="cenefa" aria-hidden="true" />
        <div className="p-6">
        <p className="mb-3 rounded-lg bg-primary-container p-3 text-sm text-ink">
          Para continuar debes leer y aceptar el aviso de privacidad. Si no lo aceptas, no se
          creará tu cuenta ni podrás iniciar sesión.
        </p>
        <div
          className="max-h-[50vh] overflow-y-auto rounded-lg border border-outline-soft p-4"
          tabIndex={0}
          aria-label="Texto del aviso de privacidad"
        >
          <TextoAviso />
        </div>
        <label className="mt-4 flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-1"
            checked={acepto}
            onChange={(e) => setAcepto(e.target.checked)}
          />
          <span>He leído el aviso de privacidad y acepto el tratamiento de mis datos personales.</span>
        </label>
        {error && (
          <p role="alert" className="input-error mt-3">
            {error}
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
          {sinAcceso && onVolver ? (
            <button className="btn-primary" type="button" onClick={onVolver}>
              Volver
            </button>
          ) : (
            <>
              <button className="btn-primary" type="button" disabled={!acepto || busy} onClick={aceptar}>
                {busy ? 'Procesando…' : 'Aceptar y continuar'}
              </button>
              <button className="btn-secondary" type="button" disabled={busy} onClick={rechazar}>
                No acepto
              </button>
            </>
          )}
        </div>
        </div>
      </div>
    </main>
  )
}
