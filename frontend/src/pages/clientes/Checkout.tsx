import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'
import { useCart } from '../../lib/carrito'
import { fetchMenu } from '../../lib/menu'
import { avisoDeCambios, sincronizarCarrito } from '../../lib/sincronizarCarrito'
import { fetchFranjas } from '../../lib/configuracion'
import type { DisponibilidadFranjas } from '../../lib/configuracion'

function aDatetimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function Checkout() {
  const { items, total, limpiar, reemplazar } = useCart()
  const navigate = useNavigate()
  const [recogida, setRecogida] = useState(() => aDatetimeLocal(new Date(Date.now() + 30 * 60_000)))
  const [error, setError] = useState<string | null>(null)
  const [pedidoPendiente, setPedidoPendiente] = useState<number | null>(null)
  const [pagando, setPagando] = useState(false)
  const [franjas, setFranjas] = useState<DisponibilidadFranjas | null>(null)

  useEffect(() => {
    // Informativo: si falla, el servidor igual valida corte y cupo al confirmar.
    fetchFranjas()
      .then(setFranjas)
      .catch(() => setFranjas(null))
  }, [])

  if (items.length === 0 && pedidoPendiente === null) {
    return (
      <section className="card">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">Tu pedido está vacío</h1>
        <p className="mt-2 text-ink-soft">Agrega platillos desde el menú para continuar.</p>
        <Link className="btn-primary mt-4 inline-flex items-center justify-center" to="/menu">
          Ver menú
        </Link>
      </section>
    )
  }

  async function pagar(pedidoId: number): Promise<boolean> {
    try {
      await api(`/api/pedidos/${pedidoId}/pagar`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
      limpiar()
      navigate(`/pedido/${pedidoId}`)
      return true
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PAGO_RECHAZADO') {
        setPedidoPendiente(pedidoId)
        setError('El pago fue rechazado; tu pedido sigue pendiente y puedes reintentar')
      } else {
        setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
      }
      return false
    }
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (new Date(recogida).getTime() < Date.now() + 10 * 60_000) {
      setError('El pedido anticipado requiere al menos 10 minutos de anticipación')
      return
    }
    setPagando(true)
    try {
      if (pedidoPendiente !== null) {
        await pagar(pedidoPendiente)
        return
      }
      // Antes de cobrar se revisa contra el menú vigente (p. ej. si cambió el día).
      let porPedir = items
      const menu = await fetchMenu().catch(() => null)
      if (menu && Array.isArray(menu.lineas)) {
        const r = sincronizarCarrito(items, menu)
        if (r.cambio) reemplazar(r.items)
        const aviso = avisoDeCambios(r)
        if (aviso) {
          // Cambió lo que se va a cobrar: el cliente lo revisa y vuelve a confirmar.
          setError(`${aviso} Revisa el resumen y confirma de nuevo.`)
          return
        }
        porPedir = r.items
      }
      const data = await api<{ pedido: { id: number } }>('/api/pedidos', {
        method: 'POST',
        body: JSON.stringify({
          items: porPedir.map((i) => ({ menuDiaId: i.menuDiaId, cantidad: i.cantidad })),
          fechaRecoleccion: new Date(recogida).toISOString(),
        }),
      })
      await pagar(data.pedido.id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setPagando(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="font-display text-3xl font-extrabold md:text-4xl">Confirmar pedido</h1>

      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}

      <section className="card">
        <h2 className="font-display text-xl font-bold">Resumen</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {items.map((i) => (
            <li key={i.menuDiaId} className="flex justify-between text-sm">
              <span>
                {i.cantidad} × {i.nombre}
              </span>
              <strong>${(i.precio * i.cantidad).toFixed(2)}</strong>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between font-display text-lg font-bold">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </p>
        <p className="mt-1 text-xs text-ink-soft">
          Total informativo; el servidor confirma el total final.
        </p>
      </section>

      <section className="card">
        <form onSubmit={confirmar} className="flex flex-col gap-4" noValidate>
          <div>
            <label className="input-label" htmlFor="recogida">
              Hora de recogida (al menos 10 minutos después)
            </label>
            <input
              id="recogida"
              className="input-field"
              type="datetime-local"
              value={recogida}
              min={aDatetimeLocal(new Date(Date.now() + 10 * 60_000))}
              onChange={(e) => setRecogida(e.target.value)}
              required
            />
            <p className="mt-1 text-xs text-ink-soft">
              Hora mínima: {aDatetimeLocal(new Date(Date.now() + 10 * 60_000)).replace('T', ' ')}
            </p>
          </div>
          {franjas && !franjas.abierto && (
            <p role="status" className="rounded-lg bg-error-container px-3 py-2 text-sm font-semibold text-error">
              Los pedidos anticipados cerraron a las {franjas.horaCorte}. Puedes pedir directamente en caja.
            </p>
          )}
          {franjas && franjas.abierto && franjas.cupoPorFranja !== null && (
            <fieldset>
              <legend className="input-label">Franjas de recogida disponibles</legend>
              <div className="flex flex-wrap gap-2">
                {franjas.franjas.map((f) => {
                  const inicio = new Date(f.inicio)
                  const hora = inicio.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                  const elegida = recogida === aDatetimeLocal(inicio)
                  return (
                    <button
                      key={f.inicio}
                      type="button"
                      disabled={f.llena}
                      aria-pressed={elegida}
                      aria-label={f.llena ? `${hora}, franja llena` : `${hora}, quedan ${franjas.cupoPorFranja! - f.ocupados} lugares`}
                      onClick={() => setRecogida(aDatetimeLocal(inicio))}
                      className={`chip ${
                        elegida ? 'bg-ink text-white' : 'border-2 border-outline-soft bg-card hover:border-ink'
                      } ${f.llena ? 'cursor-not-allowed line-through opacity-50' : ''}`}
                    >
                      {hora}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                Cada franja dura {franjas.franjaMinutos} minutos y admite hasta {franjas.cupoPorFranja} pedidos.
              </p>
            </fieldset>
          )}
          <button
            className="btn-primary"
            type="submit"
            disabled={pagando || (franjas !== null && !franjas.abierto)}
          >
            {pagando ? 'Procesando…' : pedidoPendiente !== null ? 'Reintentar pago' : 'Confirmar y pagar'}
          </button>
        </form>
      </section>
    </div>
  )
}
