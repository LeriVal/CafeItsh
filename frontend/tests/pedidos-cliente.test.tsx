import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCart } from '../src/lib/carrito'
import { AuthProvider } from '../src/lib/auth'
import { CartProvider } from '../src/lib/carrito'
import { rearmarCarrito } from '../src/lib/pedirDeNuevo'
import type { MenuDia } from '../src/lib/menu'
import type { MiPedido } from '../src/lib/seguimiento'
import MisPedidos from '../src/pages/clientes/MisPedidos'

function pedido(parcial: Partial<MiPedido> & { id: number; numero: string; estado: string }): MiPedido {
  return {
    tipo: 'anticipado',
    total: '75.00',
    fechaRecoleccion: new Date(Date.now() + 3600_000).toISOString(),
    pagoReferencia: 'SIM-X',
    detalle: [
      { menuDiaId: 1, platilloId: 10, nombre: 'Café de olla', cantidad: 2, precioUnitario: '20.00', subtotal: '40.00' },
      { menuDiaId: 2, platilloId: 20, nombre: 'Gordita', cantidad: 1, precioUnitario: '35.00', subtotal: '35.00' },
    ],
    ...parcial,
  }
}

const MENU_HOY: MenuDia = {
  fecha: '2026-11-30',
  lineas: [
    { id: 101, fecha: '2026-11-30', precio: '22.00', disponible: true, especial: false, platillo: { id: 10, nombre: 'Café de olla', categoria: null, descripcion: null } },
    { id: 102, fecha: '2026-11-30', precio: '35.00', disponible: false, especial: false, platillo: { id: 20, nombre: 'Gordita', categoria: null, descripcion: null } },
  ],
}

describe('rearmarCarrito (Pedir de nuevo)', () => {
  it('empareja por platillo, usa el precio de hoy y omite lo no disponible', () => {
    const r = rearmarCarrito(pedido({ id: 1, numero: 'A-1', estado: 'Entregado' }), MENU_HOY)
    expect(r.items).toEqual([{ menuDiaId: 101, nombre: 'Café de olla', precio: 22, cantidad: 2 }])
    expect(r.omitidos).toEqual(['Gordita'])
  })

  it('omite lo que ya no está en el menú de hoy', () => {
    const r = rearmarCarrito(pedido({ id: 1, numero: 'A-1', estado: 'Entregado' }), { fecha: 'x', lineas: [] })
    expect(r.items).toEqual([])
    expect(r.omitidos).toEqual(['Café de olla', 'Gordita'])
  })
})

function CarritoVisible() {
  const { items } = useCart()
  return <p data-testid="carrito">{items.map((i) => `${i.cantidad}x${i.nombre}`).join(',')}</p>
}

function montar(pedidos: MiPedido[], extra: (url: string, init?: RequestInit) => unknown) {
  localStorage.setItem('itsh.token', 'tok')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init?: RequestInit) => {
      const u = String(url)
      if (u.includes('/api/auth/me')) {
        return { ok: true, status: 200, json: async () => ({ usuario: { id: 9, nombre: 'Alu', correo: 'a@itsh.edu.mx', rol: 'usuario' } }) }
      }
      if (u.includes('/api/pedidos/mios')) return { ok: true, status: 200, json: async () => ({ pedidos }) }
      if (u.includes('/api/avisos')) return { ok: true, status: 200, json: async () => ({ avisos: [] }) }
      return extra(u, init)
    }),
  )
  return render(
    <MemoryRouter initialEntries={['/mis-pedidos']}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/mis-pedidos" element={<MisPedidos />} />
            <Route path="/menu" element={<CarritoVisible />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('mis pedidos: cancelar y pedir de nuevo', () => {
  it('solo ofrece cancelar mientras el pedido está Pendiente o Pagado', async () => {
    montar(
      [
        pedido({ id: 1, numero: 'A-1', estado: 'Pagado' }),
        pedido({ id: 2, numero: 'A-2', estado: 'En preparación' }),
        pedido({ id: 3, numero: 'A-3', estado: 'Entregado' }),
      ],
      () => {
        throw new Error('sin llamadas extra')
      },
    )
    await screen.findByText('A-1')
    expect(screen.getAllByRole('button', { name: 'Cancelar pedido' })).toHaveLength(1)
  })

  it('pide confirmación y muestra el reembolso', async () => {
    const llamadas: string[] = []
    montar([pedido({ id: 7, numero: 'A-7', estado: 'Pagado' })], (u, init) => {
      llamadas.push(`${init?.method ?? 'GET'} ${u}`)
      return {
        ok: true,
        status: 200,
        json: async () => ({
          pedido: pedido({ id: 7, numero: 'A-7', estado: 'Cancelado' }),
          reembolso: { referencia: 'REF-SIM-1', monto: '75.00' },
        }),
      }
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    expect(llamadas).toHaveLength(0) // todavía no cancela
    await userEvent.click(screen.getByRole('button', { name: 'Sí, cancelar A-7' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Se reembolsaron $75.00')
    expect(llamadas[0]).toContain('POST')
    expect(llamadas[0]).toContain('/api/pedidos/7/cancelar')
  })

  it('"No" deja el pedido como estaba', async () => {
    const llamadas: string[] = []
    montar([pedido({ id: 7, numero: 'A-7', estado: 'Pendiente' })], (u) => {
      llamadas.push(u)
      throw new Error('no debe llamar')
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    await userEvent.click(screen.getByRole('button', { name: 'No' }))
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument()
    expect(llamadas).toHaveLength(0)
  })

  it('muestra el error cuando cocina ya empezó', async () => {
    montar([pedido({ id: 7, numero: 'A-7', estado: 'Pagado' })], () => ({
      ok: false,
      status: 409,
      json: async () => ({ error: { code: 'INVALID_TRANSITION', message: 'Cocina ya empezó tu pedido y ya no se puede cancelar; acércate a caja' } }),
    }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, cancelar A-7' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cocina ya empezó')
  })

  it('"Pedir de nuevo" carga el carrito con el menú de hoy y va al menú', async () => {
    montar([pedido({ id: 5, numero: 'A-5', estado: 'Entregado' })], (u) => {
      if (u.includes('/api/menu')) return { ok: true, status: 200, json: async () => MENU_HOY }
      throw new Error(u)
    })
    await userEvent.click(await screen.findByRole('button', { name: /pedir de nuevo/i }))
    await waitFor(() => {
      expect(screen.getByTestId('carrito')).toHaveTextContent('2xCafé de olla')
    })
    expect(screen.getByTestId('carrito')).not.toHaveTextContent('Gordita')
  })

  it('"Pedir de nuevo" avisa si nada está disponible hoy', async () => {
    montar([pedido({ id: 5, numero: 'A-5', estado: 'Entregado' })], (u) => {
      if (u.includes('/api/menu')) return { ok: true, status: 200, json: async () => ({ fecha: 'x', lineas: [] }) }
      throw new Error(u)
    })
    await userEvent.click(await screen.findByRole('button', { name: /pedir de nuevo/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ninguno de los platillos')
  })
})
