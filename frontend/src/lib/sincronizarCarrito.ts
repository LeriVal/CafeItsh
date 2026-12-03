import type { CartItem } from './carrito'
import { MAX_POR_LINEA } from './carrito'
import type { MenuDia } from './menu'

export interface CarritoSincronizado {
  items: CartItem[]
  /** Platillos que hoy no se pueden comprar y salieron del carrito. */
  quitados: string[]
  /** Algún precio guardado difiere del de hoy. */
  cambioPrecio: boolean
  /** Hay que guardar el carrito nuevo. */
  cambio: boolean
}

/**
 * El carrito persiste entre días, pero cada línea apunta al menú de una fecha.
 * Empareja lo guardado con el menú de hoy (por línea o, si es de otro día, por
 * platillo), toma el precio vigente y retira lo que hoy no se vende.
 */
export function sincronizarCarrito(guardados: CartItem[], menu: MenuDia): CarritoSincronizado {
  const items: CartItem[] = []
  const quitados: string[] = []
  let cambioPrecio = false
  let cambio = false
  for (const g of guardados) {
    const linea =
      menu.lineas.find((l) => l.id === g.menuDiaId) ??
      menu.lineas.find((l) => l.platillo.nombre === g.nombre)
    if (!linea || !linea.disponible) {
      quitados.push(g.nombre)
      cambio = true
      continue
    }
    const precio = Number(linea.precio)
    if (precio !== g.precio) cambioPrecio = true
    if (precio !== g.precio || linea.id !== g.menuDiaId) cambio = true
    const repetido = items.find((i) => i.menuDiaId === linea.id)
    if (repetido) {
      repetido.cantidad = Math.min(MAX_POR_LINEA, repetido.cantidad + g.cantidad)
      cambio = true
      continue
    }
    items.push({ menuDiaId: linea.id, nombre: linea.platillo.nombre, precio, cantidad: g.cantidad })
  }
  return { items, quitados, cambioPrecio, cambio }
}

/** Texto para el cliente cuando el total de su carrito cambió; null si no hay nada que avisar. */
export function avisoDeCambios(r: CarritoSincronizado): string | null {
  const partes: string[] = []
  if (r.quitados.length > 0) {
    partes.push(`Quitamos de tu carrito lo que hoy no se vende: ${r.quitados.join(', ')}.`)
  }
  if (r.cambioPrecio) partes.push('Actualizamos los precios a los de hoy.')
  return partes.length > 0 ? partes.join(' ') : null
}
