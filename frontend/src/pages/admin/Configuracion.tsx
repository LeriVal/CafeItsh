import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../lib/api'
import { FRANJAS_VALIDAS, fetchConfiguracion, guardarConfiguracion } from '../../lib/configuracion'

/** Hora de corte y cupo por franja de los pedidos anticipados (FR-035). */
export default function Configuracion() {
  const [horaCorte, setHoraCorte] = useState('')
  const [franja, setFranja] = useState('15')
  const [cupo, setCupo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    fetchConfiguracion()
      .then(({ configuracion }) => {
        setHoraCorte(configuracion.horaCorte ?? '')
        setFranja(String(configuracion.franjaMinutos))
        setCupo(configuracion.cupoPorFranja === null ? '' : String(configuracion.cupoPorFranja))
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'No se pudo conectar'))
      .finally(() => setCargando(false))
  }, [])

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setAviso(null)
    try {
      await guardarConfiguracion({
        horaCorte: horaCorte === '' ? null : horaCorte,
        franjaMinutos: Number(franja),
        cupoPorFranja: cupo.trim() === '' ? null : Number(cupo),
      })
      setAviso('Configuración guardada')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">Pedidos anticipados</h1>
        <p className="mt-1 text-ink-soft">
          Define hasta qué hora se aceptan pedidos anticipados y cuántos caben por franja de recogida.
        </p>
      </div>

      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}
      {aviso && (
        <p role="status" className="rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
          {aviso}
        </p>
      )}

      <section className="card max-w-2xl">
        {cargando ? (
          <p className="text-ink-soft">Cargando configuración…</p>
        ) : (
          <form onSubmit={guardar} className="flex flex-col gap-4" noValidate>
            <div>
              <label className="input-label" htmlFor="cfg-corte">
                Hora de corte
              </label>
              <input
                id="cfg-corte"
                className="input-field"
                type="time"
                value={horaCorte}
                onChange={(e) => setHoraCorte(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-soft">
                Pasada esta hora ya no se aceptan pedidos anticipados. Déjala vacía para no poner límite.
              </p>
            </div>
            <div>
              <label className="input-label" htmlFor="cfg-franja">
                Duración de cada franja de recogida
              </label>
              <select
                id="cfg-franja"
                className="input-field"
                value={franja}
                onChange={(e) => setFranja(e.target.value)}
              >
                {FRANJAS_VALIDAS.map((m) => (
                  <option key={m} value={m}>
                    {m} minutos
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label" htmlFor="cfg-cupo">
                Pedidos máximos por franja
              </label>
              <input
                id="cfg-cupo"
                className="input-field"
                type="number"
                min={1}
                max={500}
                value={cupo}
                onChange={(e) => setCupo(e.target.value)}
                placeholder="Sin límite"
              />
              <p className="mt-1 text-xs text-ink-soft">
                Evita que muchos alumnos pidan para el mismo minuto del receso. Vacío = sin límite.
              </p>
            </div>
            <button className="btn-primary self-start" type="submit">
              Guardar configuración
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
