import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'

/** Solicitud de enlace para cambiar la contraseña (FR-033). */
export default function OlvideContrasena() {
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const r = await api<{ mensaje: string }>('/api/auth/olvide-contrasena', {
        method: 'POST',
        body: JSON.stringify({ correo }),
      })
      setMensaje(r.mensaje)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-6">
      <div className="card overflow-hidden !p-0">
        <div className="cenefa" aria-hidden="true" />
        <div className="p-6">
          <h1 className="font-display text-3xl font-extrabold">Recupera tu contraseña</h1>
          {mensaje ? (
            <>
              <p role="status" className="mt-4 rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
                {mensaje}
              </p>
              <Link className="btn-secondary mt-6 w-full" to="/login">
                Volver a iniciar sesión
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-ink-soft">
                Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.
              </p>
              <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
                <div>
                  <label className="input-label" htmlFor="olvide-correo">
                    Correo electrónico
                  </label>
                  <input
                    id="olvide-correo"
                    className="input-field"
                    type="email"
                    autoComplete="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    required
                  />
                </div>
                {error && (
                  <p role="alert" className="input-error">
                    {error}
                  </p>
                )}
                <button className="btn-primary" type="submit" disabled={busy}>
                  {busy ? 'Enviando…' : 'Enviar enlace'}
                </button>
              </form>
              <p className="mt-4 text-sm text-ink-soft">
                <Link className="font-bold text-primary" to="/login">
                  Volver a iniciar sesión
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
