import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AceptarAviso from '../../components/AceptarAviso'
import IlustracionCafeteria from '../../components/IlustracionCafeteria'
import { ApiError } from '../../lib/api'
import { ROL_HOME, useAuth } from '../../lib/auth'
import Icon from '../../components/Icon'

export default function Login() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [avisoPendiente, setAvisoPendiente] = useState(false)

  if (usuario) {
    navigate(ROL_HOME[usuario.rol], { replace: true })
    return null
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const logged = await login(correo, password)
      navigate(ROL_HOME[logged.rol], { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'AVISO_PENDIENTE') {
        setAvisoPendiente(true)
        return
      }
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setBusy(false)
    }
  }

  if (avisoPendiente) {
    return (
      <AceptarAviso
        correo={correo}
        password={password}
        onAceptado={(u) => navigate(ROL_HOME[u.rol], { replace: true })}
        onRechazado={() => {
          setAvisoPendiente(false)
          setPassword('')
          setError('Sin aceptar el aviso de privacidad no puedes iniciar sesión.')
        }}
      />
    )
  }

  return (
    <main className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="relative min-h-[240px] overflow-hidden bg-cafe-dark md:min-h-screen">
        <IlustracionCafeteria className="absolute inset-0 h-full w-full" />
      </section>
      <section className="flex flex-col justify-center p-6 md:p-14">
      <div className="mx-auto w-full max-w-sm">
        <p className="font-display text-4xl font-extrabold leading-[1] text-primary md:text-5xl">
          Pide antes.
          <br />
          Recoge sin fila.
        </p>
        <h1 className="mt-8 font-display text-2xl font-extrabold">Cafetería ITSH</h1>
        <p className="mt-1 text-ink-soft">Inicia sesión para continuar</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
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
              Contraseña
            </label>
            <input
              id="password"
              className="input-field"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p role="alert" className="input-error">
              {error}
            </p>
          )}
          <button className="btn-primary" type="submit" disabled={busy}>
            <Icon name="login" className="mr-2" />
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="mt-4 text-sm text-ink-soft">
          <Link className="font-bold text-primary" to="/olvide-contrasena">¿Olvidaste tu contraseña?</Link>
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          <Link className="font-bold text-primary" to="/aviso-privacidad">Aviso de privacidad</Link>
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          ¿Eres alumno o docente? <Link className="font-bold text-primary" to="/registro">Crea tu cuenta</Link>
        </p>
      </div>
      </section>
    </main>
  )
}
