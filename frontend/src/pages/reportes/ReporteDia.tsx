import { useCallback, useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import { ApiError } from '../../lib/api'
import { descargarExcel, fetchReporte } from '../../lib/reportes'
import type { ReporteDia as Reporte } from '../../lib/reportes'
import ReporteImprimible from './ReporteImprimible'

function hoyLocal(): string {
  return new Date().toLocaleDateString('en-CA')
}

function minutos(valor: number | null): string {
  return valor === null ? 'Sin datos' : `${valor} min`
}

const NOMBRE_TIPO: Record<string, string> = { anticipado: 'Anticipados', mostrador: 'Mostrador' }

/** Reporte y corte del día (FR-031); lo usan administración y caja. */
export default function ReporteDia({ titulo = 'Reporte del día' }: { titulo?: string }) {
  const [fecha, setFecha] = useState(hoyLocal())
  const [reporte, setReporte] = useState<Reporte | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [exportando, setExportando] = useState(false)
  const [opciones, setOpciones] = useState(false)
  const [imprimiendo, setImprimiendo] = useState(false)

  // La hoja se monta solo para imprimir; el nombre del documento es el nombre sugerido del PDF.
  useEffect(() => {
    if (!imprimiendo) return
    const tituloPrevio = document.title
    document.title = `reporte-${fecha}`
    document.body.classList.add('imprimiendo-reporte')
    const terminar = () => setImprimiendo(false)
    window.addEventListener('afterprint', terminar)
    const espera = window.setTimeout(() => window.print(), 100)
    return () => {
      window.clearTimeout(espera)
      window.removeEventListener('afterprint', terminar)
      document.body.classList.remove('imprimiendo-reporte')
      document.title = tituloPrevio
    }
  }, [imprimiendo, fecha])

  const cargar = useCallback(async (dia: string) => {
    setCargando(true)
    try {
      setReporte(await fetchReporte(dia))
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar(fecha)
  }, [cargar, fecha])

  async function exportar() {
    setExportando(true)
    try {
      await descargarExcel(fecha)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar')
    } finally {
      setExportando(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">{titulo}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <input
            className="input-field w-auto"
            type="date"
            value={fecha}
            max={hoyLocal()}
            onChange={(e) => setFecha(e.target.value)}
            aria-label="Fecha del reporte"
          />
          <div
            className="relative"
            onKeyDown={(e) => e.key === 'Escape' && setOpciones(false)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpciones(false)}
          >
            <button
              className="btn-primary"
              type="button"
              aria-expanded={opciones}
              onClick={() => setOpciones((v) => !v)}
              disabled={exportando || cargando || !reporte || reporte.fecha !== fecha}
            >
              <Icon name="download" className="mr-2" />
              {exportando ? 'Guardando…' : 'Guardar reporte'}
            </button>
            {opciones && (
              <div className="absolute right-0 z-30 mt-2 flex w-60 flex-col gap-1 rounded-2xl border border-outline-soft bg-card p-2 shadow-lg">
                <button
                  className="flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-left font-bold hover:bg-primary-container"
                  type="button"
                  onClick={() => {
                    setOpciones(false)
                    setImprimiendo(true)
                  }}
                >
                  <Icon name="picture_as_pdf" className="mr-3 text-error" />
                  Guardar como PDF
                </button>
                <button
                  className="flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-left font-bold hover:bg-primary-container"
                  type="button"
                  onClick={() => {
                    setOpciones(false)
                    void exportar()
                  }}
                >
                  <Icon name="table_view" className="mr-3 text-primary" />
                  Guardar como Excel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {imprimiendo && reporte && <ReporteImprimible reporte={reporte} titulo={titulo} />}

      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}

      {cargando && !reporte ? (
        <p className="text-ink-soft">Cargando reporte…</p>
      ) : reporte ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card border-l-8 border-l-maiz">
              <p className="font-display text-4xl font-extrabold" aria-label="Ventas totales">
                ${reporte.ventas.total}
              </p>
              <p className="font-bold text-primary">Ventas del día</p>
            </div>
            <div className="card border-l-8 border-l-maiz">
              <p className="font-display text-4xl font-extrabold" aria-label="Pedidos pagados">
                {reporte.ventas.pedidos}
              </p>
              <p className="font-bold text-primary">Pedidos pagados</p>
            </div>
            <div className="card border-l-8 border-l-maiz">
              <p className="font-display text-4xl font-extrabold" aria-label="Ticket promedio">
                ${reporte.ventas.ticketPromedio}
              </p>
              <p className="font-bold text-primary">Ticket promedio</p>
            </div>
          </div>

          <section className="card">
            <h2 className="font-display text-xl font-bold">Tiempos promedio</h2>
            <dl className="mt-3 grid gap-3 md:grid-cols-3">
              <div>
                <dt className="text-sm text-ink-soft">Espera en cola</dt>
                <dd className="font-bold">{minutos(reporte.tiempos.esperaPromedioMin)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-soft">Preparación</dt>
                <dd className="font-bold">{minutos(reporte.tiempos.preparacionPromedioMin)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-soft">Del pedido a la entrega</dt>
                <dd className="font-bold">{minutos(reporte.tiempos.totalPromedioMin)}</dd>
              </div>
            </dl>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="card">
              <h2 className="font-display text-xl font-bold">Por tipo de pedido</h2>
              {reporte.porTipo.length === 0 ? (
                <p className="mt-2 text-sm text-ink-soft">Sin ventas este día.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1">
                  {reporte.porTipo.map((t) => (
                    <li key={t.tipo} className="flex justify-between text-sm">
                      <span>
                        {NOMBRE_TIPO[t.tipo] ?? t.tipo} ({t.pedidos})
                      </span>
                      <strong>${t.total}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card">
              <h2 className="font-display text-xl font-bold">Pedidos por estado</h2>
              {reporte.porEstado.length === 0 ? (
                <p className="mt-2 text-sm text-ink-soft">Sin pedidos este día.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1">
                  {reporte.porEstado.map((e) => (
                    <li key={e.estado} className="flex justify-between text-sm">
                      <span>{e.estado}</span>
                      <strong>{e.pedidos}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card">
            <h2 className="font-display text-xl font-bold">Platillos vendidos</h2>
            {reporte.porPlatillo.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">Sin ventas este día.</p>
            ) : (
              <table className="mt-3 w-full text-left text-sm">
                <thead className="bg-surface-container">
                  <tr>
                    <th className="p-2">Platillo</th>
                    <th className="p-2 text-right">Cantidad</th>
                    <th className="p-2 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.porPlatillo.map((p) => (
                    <tr key={p.nombre} className="border-t border-outline-soft">
                      <td className="p-2 font-bold">{p.nombre}</td>
                      <td className="p-2 text-right">{p.cantidad}</td>
                      <td className="p-2 text-right">${p.importe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}
