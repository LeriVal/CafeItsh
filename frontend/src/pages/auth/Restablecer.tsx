import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'

/** Pantalla a la que llega el enlace de recuperación: elegir contraseña nueva (FR-033). */
export default function Restablecer() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [tokenInvalido, setTokenInvalido] = useState(false)
  const [hecho, setHecho] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres')
      return
    }
    if (password !== confirmar) {
      setError('Las contraseñas no coinciden')
      return
    }
    setBusy(true)
    try {
      const r = await api<{ mensaje: string }>('/api/auth/restablecer', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
      setHecho(r.mensaje)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'TOKEN_INVALIDO') setTokenInvalido(true)
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setBusy(false)
    }
  }

  const sinEnlace = token === '' || tokenInvalido

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-6">
      <div className="card overflow-hidden !p-0">
        <div className="cenefa" aria-hidden="true" />
        <div className="p-6">
          <h1 className="font-display text-3xl font-extrabold">Nueva contraseña</h1>
          {hecho ? (
            <>
              <p role="status" className="mt-4 rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
                {hecho}
              </p>
              <Link className="btn-primary mt-6 w-full" to="/login">
                Iniciar sesión
              </Link>
            </>
          ) : sinEnlace ? (
            <>
              <p role="alert" className="input-error mt-4">
                {error ?? 'El enlace no es válido o ya venció; solicita uno nuevo'}
              </p>
              <Link className="btn-primary mt-6 w-full" to="/olvide-contrasena">
                Pedir un enlace nuevo
              </Link>
            </>
          ) : (
            <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
              <div>
                <label className="input-label" htmlFor="nueva-password">
                  Contraseña nueva (mínimo 8 caracteres)
                </label>
                <input
                  id="nueva-password"
                  className="input-field"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="input-label" htmlFor="confirmar-password">
                  Repite la contraseña
                </label>
                <input
                  id="confirmar-password"
                  className="input-field"
                  type="password"
                  autoComplete="new-password"
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p role="alert" className="input-error">
                  {error}
                </p>
              )}
              <button className="btn-primary" type="submit" disabled={busy}>
                {busy ? 'Guardando…' : 'Cambiar contraseña'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
