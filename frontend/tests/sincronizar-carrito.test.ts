import { describe, expect, it } from 'vitest'
import type { MenuDia } from '../src/lib/menu'
import { avisoDeCambios, sincronizarCarrito } from '../src/lib/sincronizarCarrito'

const linea = (id: number, nombre: string, precio: string, disponible = true) => ({
  id,
  fecha: '2030-01-02',
  precio,
  disponible,
  especial: false,
  platillo: { id, nombre, categoria: null, descripcion: null },
})

const MENU: MenuDia = {
  fecha: '2030-01-02',
  lineas: [linea(10, 'Café de olla', '20.00'), linea(11, 'Molletes', '35.00', false)],
}

describe('carrito guardado de otro día', () => {
  it('pasa el platillo a la línea de hoy sin molestar al cliente', () => {
    const r = sincronizarCarrito([{ menuDiaId: 1, nombre: 'Café de olla', precio: 20, cantidad: 2 }], MENU)
    expect(r.items).toEqual([{ menuDiaId: 10, nombre: 'Café de olla', precio: 20, cantidad: 2 }])
    expect(r.cambio).toBe(true)
    expect(avisoDeCambios(r)).toBeNull()
  })

  it('retira lo que hoy no se vende y avisa de precios nuevos', () => {
    const r = sincronizarCarrito(
      [
        { menuDiaId: 2, nombre: 'Molletes', precio: 35, cantidad: 1 },
        { menuDiaId: 3, nombre: 'Sope', precio: 10, cantidad: 1 },
        { menuDiaId: 10, nombre: 'Café de olla', precio: 18, cantidad: 1 },
      ],
      MENU,
    )
    expect(r.items.map((i) => i.precio)).toEqual([20])
    expect(r.quitados).toEqual(['Molletes', 'Sope'])
    expect(avisoDeCambios(r)).toContain('precios')
  })

  it('no cambia nada si el carrito ya es de hoy', () => {
    const r = sincronizarCarrito([{ menuDiaId: 10, nombre: 'Café de olla', precio: 20, cantidad: 1 }], MENU)
    expect(r.cambio).toBe(false)
  })
})
