import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ActivarAvisos from '../../components/ActivarAvisos'
import Icon from '../../components/Icon'
import StatusBadge from '../../components/StatusBadge'
import { ApiError } from '../../lib/api'
import { useCart } from '../../lib/carrito'
import { fetchMenu } from '../../lib/menu'
import { SONDEO_MS } from '../../lib/operacion'
import { rearmarCarrito } from '../../lib/pedirDeNuevo'
import { cancelarPedido, marcarVista, misAvisos, misPedidos } from '../../lib/seguimiento'
import type { Aviso, MiPedido } from '../../lib/seguimiento'

export default function MisPedidos() {
  const [pedidos, setPedidos] = useState<MiPedido[]>([])
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [abierto, setAbierto] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const { reemplazar } = useCart()
  const navigate = useNavigate()

  const cargar = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([misPedidos(), misAvisos()])
      setPedidos(p.pedidos)
      setAvisos(a.avisos.filter((x) => !x.leida))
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

  async function verAviso(id: number) {
    try {
      await marcarVista(id)
      setAvisos((prev) => prev.filter((a) => a.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    }
  }

  async function cancelar(p: MiPedido) {
    setError(null)
    setInfo(null)
    try {
      const r = await cancelarPedido(p.id)
      setConfirmando(null)
      setInfo(
        r.reembolso
          ? `Pedido ${p.numero} cancelado. Se reembolsaron $${r.reembolso.monto} (referencia ${r.reembolso.referencia}).`
          : `Pedido ${p.numero} cancelado.`,
      )
      await cargar()
    } catch (err) {
      setConfirmando(null)
      // Se recarga primero: cargar() limpia el error y el mensaje debe quedar visible.
      await cargar()
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    }
  }

  async function pedirDeNuevo(p: MiPedido) {
    setError(null)
    setInfo(null)
    try {
      const menu = await fetchMenu()
      const { items, omitidos } = rearmarCarrito(p, menu)
      if (items.length === 0) {
        setError('Ninguno de los platillos de ese pedido está disponible hoy')
        return
      }
      reemplazar(items)
      const partes = [`Agregamos ${items.length} platillo${items.length === 1 ? '' : 's'} de tu pedido ${p.numero} al carrito.`]
      if (omitidos.length > 0) partes.push(`Hoy no están disponibles: ${omitidos.join(', ')}.`)
      navigate('/menu', { state: { aviso: partes.join(' ') } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    }
  }

  const activos = pedidos.filter((p) => p.estado !== 'Entregado' && p.estado !== 'Cancelado').length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">
          Mis pedidos {pedidos.length > 0 && <span>({activos} activo{activos === 1 ? '' : 's'})</span>}
        </h1>
        <Link className="btn-secondary min-h-[44px] text-sm" to="/menu">
          Nuevo pedido
        </Link>
      </div>

      <ActivarAvisos />

      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}

      {info && (
        <p role="status" className="rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
          {info}
        </p>
      )}

      {avisos.map((a) => (
        <section key={a.id} className="card border-2 border-primary bg-primary-container" aria-label="Aviso de pedido listo">
          <p className="font-bold text-primary">
            ¡Tu pedido {a.numero} está listo para recoger!
          </p>
          <button
            className="btn-secondary mt-3 min-h-[44px] text-sm"
            type="button"
            onClick={() => void verAviso(a.id)}
          >
            Marcar como visto
          </button>
        </section>
      ))}

      {cargando ? (
        <p className="text-ink-soft">Cargando tus pedidos…</p>
      ) : pedidos.length === 0 ? (
        <section className="card">
          <p className="text-ink-soft">
            Aún no tienes pedidos. <Link className="font-bold text-primary" to="/menu">Ver menú</Link>
          </p>
        </section>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {pedidos.map((p) => (
            <article key={p.id} className="ticket">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="folio text-3xl">{p.numero}</h2>
                <StatusBadge estado={p.estado} />
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                Total ${Number(p.total).toFixed(2)}
                {p.fechaRecoleccion
                  ? ` · Recogida ${new Date(p.fechaRecoleccion).toLocaleString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
                  : ''}
              </p>
              <button
                className="btn-secondary mt-3 min-h-[44px] text-sm"
                type="button"
                onClick={() => setAbierto(abierto === p.id ? null : p.id)}
                aria-expanded={abierto === p.id}
              >
                {abierto === p.id ? 'Ocultar detalle' : `Ver detalle de ${p.numero}`}
              </button>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.tipo === 'anticipado' && (
                  <button
                    className="btn-secondary min-h-[44px] text-sm"
                    type="button"
                    onClick={() => void pedirDeNuevo(p)}
                  >
                    <Icon name="replay" className="mr-1 !text-[20px]" />
                    Pedir de nuevo
                  </button>
                )}
                {(p.estado === 'Pendiente' || p.estado === 'Pagado') &&
                  (confirmando === p.id ? (
                    <>
                      <button
                        className="btn-primary min-h-[44px] text-sm"
                        type="button"
                        onClick={() => void cancelar(p)}
                      >
                        Sí, cancelar {p.numero}
                      </button>
                      <button
                        className="btn-secondary min-h-[44px] text-sm"
                        type="button"
                        onClick={() => setConfirmando(null)}
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn-secondary min-h-[44px] text-sm"
                      type="button"
                      onClick={() => setConfirmando(p.id)}
                    >
                      Cancelar pedido
                    </button>
                  ))}
              </div>
              {abierto === p.id && (
                <ul className="mt-3 flex flex-col gap-2 border-t border-outline-soft pt-3">
                  {p.detalle.map((d) => (
                    <li key={d.menuDiaId} className="flex justify-between text-sm">
                      <span>
                        {d.cantidad} × {d.nombre}
                      </span>
                      <strong>${Number(d.subtotal).toFixed(2)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
