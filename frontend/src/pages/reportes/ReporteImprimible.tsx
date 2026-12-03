import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import IlustracionCafeteria from '../../components/IlustracionCafeteria'
import type { ReporteDia } from '../../lib/reportes'

const NOMBRE_TIPO: Record<string, string> = { anticipado: 'Anticipados', mostrador: 'Mostrador' }
const EN_PRIMERA = 8
const POR_PAGINA = 18

function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(`${fecha}T12:00:00Z`),
  )
}

function Panel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="hoja-panel">
      <h2>{titulo}</h2>
      {children}
    </section>
  )
}

function TablaPlatillos({ filas, maximo }: { filas: ReporteDia['porPlatillo']; maximo: number }) {
  if (filas.length === 0) return <p>Sin ventas este día.</p>
  return (
    <table>
      <thead>
        <tr>
          <th>Platillo</th>
          <th className="num">Cantidad</th>
          <th className="num">Importe</th>
          <th aria-hidden="true" />
        </tr>
      </thead>
      <tbody>
        {filas.map((p) => (
          <tr key={p.nombre}>
            <td>{p.nombre}</td>
            <td className="num">{p.cantidad}</td>
            <td className="num">${p.importe}</td>
            <td className="barra">
              <span style={{ width: `${maximo === 0 ? 0 : (p.cantidad / maximo) * 100}%` }} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Hoja({ fecha, titulo, children }: { fecha: string; titulo: string; children: ReactNode }) {
  return (
    <div className="hoja-pagina">
      <IlustracionCafeteria className="hoja-fondo" />
      <div className="hoja-contenido">
        <header className="hoja-encabezado">
          <p>Cafetería ITSH</p>
          <h1>{titulo}</h1>
          <p className="fecha">{fechaLarga(fecha)}</p>
        </header>
        {children}
      </div>
    </div>
  )
}

/** Versión del reporte para "Guardar como PDF": hojas tamaño carta sobre la ilustración de la cafetería. */
export default function ReporteImprimible({ reporte, titulo }: { reporte: ReporteDia; titulo: string }) {
  const maximo = Math.max(0, ...reporte.porPlatillo.map((p) => p.cantidad))
  const resto = reporte.porPlatillo.slice(EN_PRIMERA)
  const paginas = Array.from({ length: Math.ceil(resto.length / POR_PAGINA) }, (_, i) =>
    resto.slice(i * POR_PAGINA, (i + 1) * POR_PAGINA),
  )
  const minutos = (n: number | null) => (n === null ? 'Sin datos' : `${n} min`)
  const cifras = [
    ['Ventas del día', `$${reporte.ventas.total}`],
    ['Pedidos pagados', String(reporte.ventas.pedidos)],
    ['Ticket promedio', `$${reporte.ventas.ticketPromedio}`],
  ]
  return createPortal(
    <div className="hoja-impresion">
      <Hoja fecha={reporte.fecha} titulo={titulo}>
        <div className="hoja-cifras">
          {cifras.map(([nombre, valor]) => (
            <div key={nombre}>
              <strong>{valor}</strong>
              <span>{nombre}</span>
            </div>
          ))}
        </div>
        <Panel titulo="Platillos vendidos">
          <TablaPlatillos filas={reporte.porPlatillo.slice(0, EN_PRIMERA)} maximo={maximo} />
        </Panel>
        <div className="hoja-columnas">
          <Panel titulo="Por tipo de pedido">
            {reporte.porTipo.length === 0 ? (
              <p>Sin ventas este día.</p>
            ) : (
              <dl>
                {reporte.porTipo.map((t) => (
                  <div key={t.tipo}>
                    <dt>
                      {NOMBRE_TIPO[t.tipo] ?? t.tipo} ({t.pedidos})
                    </dt>
                    <dd>${t.total}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Panel>
          <Panel titulo="Pedidos por estado">
            {reporte.porEstado.length === 0 ? (
              <p>Sin pedidos este día.</p>
            ) : (
              <dl>
                {reporte.porEstado.map((e) => (
                  <div key={e.estado}>
                    <dt>{e.estado}</dt>
                    <dd>{e.pedidos}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Panel>
        </div>
        <Panel titulo="Tiempos promedio">
          <dl className="hoja-tiempos">
            <div>
              <dt>Espera en cola</dt>
              <dd>{minutos(reporte.tiempos.esperaPromedioMin)}</dd>
            </div>
            <div>
              <dt>Preparación</dt>
              <dd>{minutos(reporte.tiempos.preparacionPromedioMin)}</dd>
            </div>
            <div>
              <dt>Pedido a entrega</dt>
              <dd>{minutos(reporte.tiempos.totalPromedioMin)}</dd>
            </div>
          </dl>
        </Panel>
      </Hoja>
      {paginas.map((filas, i) => (
        <Hoja key={i} fecha={reporte.fecha} titulo={titulo}>
          <Panel titulo="Platillos vendidos (continuación)">
            <TablaPlatillos filas={filas} maximo={maximo} />
          </Panel>
        </Hoja>
      ))}
    </div>,
    document.body,
  )
}
