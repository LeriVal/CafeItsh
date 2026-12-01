import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AceptarAviso from '../../components/AceptarAviso'
import { ApiError, api } from '../../lib/api'
import { ROL_HOME, useAuth } from '../../lib/auth'

export default function Register() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [creada, setCreada] = useState(false)

  if (usuario) {
    navigate('/menu', { replace: true })
    return null
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ nombre, correo, password }),
      })
      setCreada(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setBusy(false)
    }
  }

  if (creada) {
    return (
      <AceptarAviso
        correo={correo}
        password={password}
        onAceptado={(u) => navigate(ROL_HOME[u.rol], { replace: true })}
        onRechazado={() => {
          setCreada(false)
          setPassword('')
          setError('No se creó tu cuenta: es necesario aceptar el aviso de privacidad.')
        }}
        mensajeCredenciales="No pudimos abrir una cuenta con esos datos. Si ya tienes una cuenta con este correo, inicia sesión o recupera tu contraseña."
        onVolver={() => {
          setCreada(false)
          setPassword('')
        }}
      />
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-6">
      <div className="card overflow-hidden !p-0"><div className="cenefa" aria-hidden="true" /><div className="p-6">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">Crear cuenta</h1>
        <p className="mt-1 text-sm text-ink-soft">Para alumnos y docentes de la cafetería</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <div>
            <label className="input-label" htmlFor="nombre">
              Nombre
            </label>
            <input
              id="nombre"
              className="input-field"
              type="text"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="input-label" htmlFor="correo">
              Correo electrónico
            </label>
            <input
              id="correo"
              className="input-field"
              type="email"
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="input-label" htmlFor="password">
              Contraseña (mínimo 8 caracteres)
            </label>
            <input
              id="password"
              className="input-field"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          {error && (
            <p role="alert" className="input-error">
              {error}
            </p>
          )}
          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? 'Creando…' : 'Crear cuenta'}
          </button>
        </form>
        <p className="mt-4 text-xs text-ink-soft">
          Al crear tu cuenta se te mostrará el{' '}
          <Link className="font-bold text-primary" to="/aviso-privacidad">aviso de privacidad</Link>, que
          debes aceptar para poder usar el sistema.
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          ¿Ya tienes cuenta? <Link className="font-bold text-primary" to="/login">Inicia sesión</Link>
        </p>
      </div></div>
    </main>
  )
}
