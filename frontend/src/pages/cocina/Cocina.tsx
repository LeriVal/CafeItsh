import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../lib/api'
import { SONDEO_MS, cambiarEstadoPedido, colaCocina } from '../../lib/operacion'
import type { PedidoCola } from '../../lib/operacion'
import StatusBadge from '../../components/StatusBadge'
import Icon from '../../components/Icon'

const SIGUIENTE: Record<string, { estado: string; etiqueta: string }> = {
  Pagado: { estado: 'En preparación', etiqueta: 'Iniciar preparación' },
  'En preparación': { estado: 'Listo', etiqueta: 'Marcar listo' },
}

export default function Cocina() {
  const [pedidos, setPedidos] = useState<PedidoCola[]>([])
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [actualizado, setActualizado] = useState<Date | null>(null)

  const cargar = useCallback(async () => {
    try {
      const data = await colaCocina()
      setPedidos(data.pedidos)
      setActualizado(new Date())
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sin conexión; reintentando…')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
    const id = setInterval(() => void cargar(), SONDEO_MS)
    return () => clearInterval(id)
  }, [cargar])

  async function avanzar(p: PedidoCola) {
    const siguiente = SIGUIENTE[p.estado]
    if (!siguiente) return
    setError(null)
    try {
      await cambiarEstadoPedido(p.id, siguiente.estado)
      await cargar()
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'INVALID_TRANSITION' || err.status === 404)) {
        setError('Otro operador ya movió ese pedido; lista actualizada')
        await cargar()
      } else {
        setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
      }
    }
  }

  function formatoHora(iso: string): string {
    return new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  }

  function retrasado(p: PedidoCola): boolean {
    return !!p.fechaRecoleccion && new Date(p.fechaRecoleccion).getTime() < Date.now()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold">Cocina ({pedidos.length})</h1>
        <div className="flex items-center gap-3">
          {actualizado && (
            <span className="text-xs text-ink-soft">
              Actualizado {actualizado.toLocaleTimeString('es-MX')}
            </span>
          )}
          <button className="btn-secondary min-h-[44px] text-sm" type="button" onClick={() => void cargar()}>
            <Icon name="refresh" className="mr-1 !text-[20px]" />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}

      {cargando ? (
        <p className="text-ink-soft">Cargando pedidos…</p>
      ) : pedidos.length === 0 ? (
        <section className="card">
          <p className="text-ink-soft">Sin pedidos por preparar. Todo al día.</p>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pedidos.map((p) => (
            <article key={p.id} className="ticket">
              <div className="flex items-start justify-between gap-2">
                <h2 className="folio text-4xl">{p.numero}</h2>
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-bold text-white ${
                    p.tipo === 'anticipado' ? 'bg-primary' : 'bg-ink'
                  }`}
                >
                  {p.tipo === 'anticipado' ? 'Anticipado' : 'Mostrador'}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {p.cliente} · {p.esperaMinutos} min en espera · <StatusBadge estado={p.estado} />
              </p>
              {p.fechaRecoleccion ? (
                <p className={`mt-1 text-sm font-bold ${retrasado(p) ? 'text-error' : ''}`}>
                  Recoge {formatoHora(p.fechaRecoleccion)}
                  {retrasado(p) && ' · ¡Retrasado!'}
                </p>
              ) : null}
              <ul className="ticket-corte mt-4 flex flex-col gap-1 pt-4">
                {p.lineas.map((l, i) => (
                  <li key={i} className="flex justify-between text-xl">
                    <span className="font-bold">{l.cantidad} × {l.nombre}</span>
                  </li>
                ))}
              </ul>
              {SIGUIENTE[p.estado] && (
                <button
                  className="btn-primary mt-4 min-h-[48px] w-full text-lg"
                  type="button"
                  onClick={() => void avanzar(p)}
                >
                  <Icon name={p.estado === 'Pagado' ? 'play_arrow' : 'check_circle'} className="mr-2" />
                  {SIGUIENTE[p.estado].etiqueta}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
