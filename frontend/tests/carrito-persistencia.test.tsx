import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CartProvider, useCart } from '../src/lib/carrito'

let ultimo: ReturnType<typeof useCart>

function Sonda() {
  ultimo = useCart()
  return null
}

function montar() {
  return render(
    <CartProvider>
      <Sonda />
    </CartProvider>,
  )
}

const GORDITA = { menuDiaId: 11, nombre: 'Gordita', precio: 35 }

describe('carrito persistente', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('sobrevive una recarga simulada', () => {
    const primera = montar()
    act(() => ultimo.agregar(GORDITA))
    act(() => ultimo.agregar(GORDITA))
    primera.unmount()

    montar()
    expect(ultimo.items).toEqual([{ ...GORDITA, cantidad: 2 }])
    expect(ultimo.total).toBe(70)
  })

  it('descarta una forma corrupta o fuera de rango', () => {
    localStorage.setItem('itsh.cart', '{no es json')
    montar()
    expect(ultimo.items).toEqual([])
    cleanup()

    localStorage.setItem(
      'itsh.cart',
      JSON.stringify([
        { ...GORDITA, cantidad: 2 },
        { menuDiaId: 'x', nombre: 'Roto', precio: 1, cantidad: 1 },
        { ...GORDITA, menuDiaId: 12, cantidad: 99 },
      ]),
    )
    montar()
    expect(ultimo.items).toEqual([{ ...GORDITA, cantidad: 2 }])
  })

  it('limpiar vacía también lo guardado', () => {
    montar()
    act(() => ultimo.agregar(GORDITA))
    act(() => ultimo.limpiar())
    expect(JSON.parse(localStorage.getItem('itsh.cart') ?? 'null')).toEqual([])
  })
})
