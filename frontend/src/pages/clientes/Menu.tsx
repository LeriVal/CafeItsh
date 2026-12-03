import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ApiError } from '../../lib/api'
import { useCart } from '../../lib/carrito'
import { fetchMenu } from '../../lib/menu'
import { avisoDeCambios, sincronizarCarrito } from '../../lib/sincronizarCarrito'
import type { MenuDia } from '../../lib/menu'
import FotoPlatillo from '../../components/FotoPlatillo'
import Icon from '../../components/Icon'

function formatoPrecio(precio: string): string {
  const n = Number(precio)
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : `$${precio}`
}

export default function Menu() {
  const [menu, setMenu] = useState<MenuDia | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState('')
  const { items, total, conteo, agregar, fijarCantidad, reemplazar } = useCart()
  const [avisoCarrito, setAvisoCarrito] = useState<string | null>(null)
  const avisoPrevio = (useLocation().state as { aviso?: string } | null)?.aviso ?? null

  useEffect(() => {
    fetchMenu()
      .then(setMenu)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'No se pudo conectar'))
      .finally(() => setCargando(false))
  }, [])

  // El carrito guardado puede traer líneas de otro día: se pone al corriente con el menú de hoy.
  useEffect(() => {
    if (!Array.isArray(menu?.lineas)) return
    const r = sincronizarCarrito(items, menu)
    if (!r.cambio) return
    reemplazar(r.items)
    setAvisoCarrito(avisoDeCambios(r))
  }, [menu, items, reemplazar])

  if (cargando) return <p className="text-ink-soft">Cargando menú…</p>

  if (error) {
    return (
      <p role="alert" className="input-error">
        {error}
      </p>
    )
  }

  if (!menu || menu.lineas.length === 0) {
    return (
      <section className="card">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">Menú del día</h1>
        <p className="mt-2 text-ink-soft">
          Aún no hay menú publicado para hoy. Vuelve más tarde.
        </p>
      </section>
    )
  }

  const categorias = [...new Set(menu.lineas.map((l) => l.platillo.categoria).filter((c): c is string => !!c))]
  const visibles = menu.lineas.filter(
    (l) =>
      (categoria === '' || l.platillo.categoria === categoria) &&
      l.platillo.nombre.toLowerCase().includes(texto.toLowerCase()),
  )

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Menú del día</h1>
        <p className="mt-1 text-ink-soft">¡Buen día! Tu café, en buenas manos.</p>
      </div>

      {avisoCarrito && (
        <p role="status" className="rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
          {avisoCarrito}
        </p>
      )}

      {avisoPrevio && (
        <p role="status" className="rounded-lg bg-primary-container px-3 py-2 text-sm font-bold text-primary">
          {avisoPrevio}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <input
          className="input-field"
          placeholder="Buscar producto..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-label="Buscar producto"
        />
        {categorias.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Categorías">
            <button
              className={`chip ${categoria === '' ? 'bg-ink text-white' : 'border-2 border-outline-soft bg-card hover:border-ink'}`}
              type="button"
              onClick={() => setCategoria('')}
            >
              Todas
            </button>
            {categorias.map((c) => (
              <button
                key={c}
                className={`chip ${categoria === c ? 'bg-ink text-white' : 'border-2 border-outline-soft bg-card hover:border-ink'}`}
                type="button"
                onClick={() => setCategoria(categoria === c ? '' : c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {visibles.length === 0 ? (
        <section className="card">
          <p className="text-ink-soft">Sin resultados para ‘{texto}’.</p>
        </section>
      ) : (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibles.map((l) => (
          <article
            key={l.id}
            className={`group card flex flex-col overflow-hidden !p-0 transition duration-150 ${l.disponible ? 'hover:border-primary hover:shadow-lg' : ''}`}
          >
            <div className={`relative ${l.disponible ? '' : 'opacity-60 grayscale'}`}>
              <FotoPlatillo
                src={l.platillo.imagen}
                nombre={l.platillo.nombre}
                categoria={l.platillo.categoria}
              />
              {l.especial && (
                <span className="absolute left-3 top-3 rounded-md bg-maiz px-2.5 py-1 text-xs font-extrabold text-ink shadow">
                  Especial del día
                </span>
              )}
            </div>
            <div className={`flex flex-1 flex-col gap-2 p-4 ${l.disponible ? '' : 'opacity-60'}`}>
              <h2 className="font-display text-xl font-bold leading-tight">{l.platillo.nombre}</h2>
              {l.platillo.descripcion && (
                <p className="text-sm text-ink-soft">{l.platillo.descripcion}</p>
              )}
              <div className="mt-auto flex items-center justify-between pt-2">
                <strong className="font-display text-3xl font-extrabold text-primary">
                  {formatoPrecio(l.precio)}
                </strong>
                {l.disponible ? (
                  <span className="text-sm font-bold text-primary">Disponible</span>
                ) : (
                  <span className="rounded-full bg-outline-soft px-3 py-1 text-xs font-bold text-ink-soft">
                    No disponible
                  </span>
                )}
              </div>
              {l.disponible &&
                (() => {
                  const enCarrito = items.find((i) => i.menuDiaId === l.id)
                  if (!enCarrito) {
                    return (
                      <button
                        className="btn-secondary mt-2 min-h-[44px]"
                        type="button"
                        onClick={() =>
                          agregar({ menuDiaId: l.id, nombre: l.platillo.nombre, precio: Number(l.precio) })
                        }
                        aria-label={`Agregar ${l.platillo.nombre}`}
                      >
                        <Icon name="add_shopping_cart" className="mr-2" />
                        Agregar
                      </button>
                    )
                  }
                  return (
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        className="btn-secondary min-h-[44px] min-w-[44px]"
                        type="button"
                        onClick={() => fijarCantidad(l.id, enCarrito.cantidad - 1)}
                        aria-label={`Quitar uno de ${l.platillo.nombre}`}
                      >
                        <Icon name="remove" />
                      </button>
                      <strong aria-label={`Cantidad de ${l.platillo.nombre}`}>
                        {enCarrito.cantidad}
                      </strong>
                      <button
                        className="btn-secondary min-h-[44px] min-w-[44px]"
                        type="button"
                        onClick={() => fijarCantidad(l.id, enCarrito.cantidad + 1)}
                        aria-label={`Agregar uno más de ${l.platillo.nombre}`}
                      >
                        <Icon name="add" />
                      </button>
                    </div>
                  )
                })()}
            </div>
          </article>
        ))}
      </div>
      )}
      <p className={`text-xs text-ink-soft ${conteo > 0 ? 'pb-20' : ''}`}>
        Fotos ilustrativas.{' '}
        <a className="font-semibold underline" href="/img/platillos/creditos.html" target="_blank" rel="noreferrer">
          Créditos de las imágenes
        </a>
      </p>
      {conteo > 0 && (
        <Link
          to="/pedido/nuevo"
          className="btn-primary fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-20 md:bottom-6 flex min-h-[48px] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-center"
        >
          <Icon name="shopping_bag" className="mr-2" />
          <span>Revisar pedido · Total: ${total.toFixed(2)}</span>
        </Link>
      )}
    </div>
  )
}
