import type { CartItem } from './carrito'
import { MAX_POR_LINEA } from './carrito'
import type { MenuDia } from './menu'
import type { MiPedido } from './seguimiento'

export interface CarritoRearmado {
  items: CartItem[]
  /** Platillos del pedido anterior que hoy no están en el menú o no están disponibles. */
  omitidos: string[]
}

/**
 * Repetir un pedido (FR-036): empareja por platillo (no por la línea del menú de
 * aquel día) con el menú de hoy; usa el precio de hoy y deja fuera lo no disponible.
 */
export function rearmarCarrito(pedido: MiPedido, menu: MenuDia): CarritoRearmado {
  const items: CartItem[] = []
  const omitidos: string[] = []
  for (const d of pedido.detalle) {
    const linea = menu.lineas.find((l) => l.platillo.id === d.platilloId)
    if (!linea || !linea.disponible) {
      omitidos.push(d.nombre)
      continue
    }
    items.push({
      menuDiaId: linea.id,
      nombre: linea.platillo.nombre,
      precio: Number(linea.precio),
      cantidad: Math.min(MAX_POR_LINEA, d.cantidad),
    })
  }
  return { items, omitidos }
}
