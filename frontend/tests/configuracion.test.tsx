import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CartProvider } from '../src/lib/carrito'
import Checkout from '../src/pages/clientes/Checkout'
import Configuracion from '../src/pages/admin/Configuracion'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('configuración de pedidos anticipados', () => {
  it('carga los valores y guarda los cambios', async () => {
    const guardados: unknown[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init?: RequestInit) => {
        if (init?.method === 'PUT') {
          guardados.push(JSON.parse(String(init.body)))
          return { ok: true, status: 200, json: async () => ({ configuracion: guardados[0] }) }
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ configuracion: { horaCorte: '11:30', franjaMinutos: 10, cupoPorFranja: 8 } }),
        }
      }),
    )
    render(<Configuracion />)
    const corte = (await screen.findByLabelText('Hora de corte')) as HTMLInputElement
    await waitFor(() => expect(corte.value).toBe('11:30'))
    expect((screen.getByLabelText('Pedidos máximos por franja') as HTMLInputElement).value).toBe('8')
    await userEvent.clear(screen.getByLabelText('Pedidos máximos por franja'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar configuración' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Configuración guardada')
    expect(guardados[0]).toEqual({ horaCorte: '11:30', franjaMinutos: 10, cupoPorFranja: null })
  })

  it('muestra el error de validación del servidor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init?: RequestInit) => {
        if (init?.method === 'PUT') {
          return {
            ok: false,
            status: 400,
            json: async () => ({ error: { code: 'VALIDATION_ERROR', message: 'El cupo debe ser un entero entre 1 y 500' } }),
          }
        }
        return { ok: true, status: 200, json: async () => ({ configuracion: { horaCorte: null, franjaMinutos: 15, cupoPorFranja: null } }) }
      }),
    )
    render(<Configuracion />)
    await screen.findByLabelText('Hora de corte')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar configuración' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('El cupo debe ser un entero')
  })
})

function franja(minutosDesdeAhora: number, llena = false, ocupados = 0) {
  const inicio = new Date(Math.ceil((Date.now() + minutosDesdeAhora * 60_000) / 900_000) * 900_000)
  return { inicio: inicio.toISOString(), fin: new Date(inicio.getTime() + 900_000).toISOString(), ocupados, llena }
}

function montarCheckout(franjas: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown) => {
      if (String(url).includes('/api/pedidos/franjas')) {
        if (franjas === null) throw new Error('sin red')
        return { ok: true, status: 200, json: async () => franjas }
      }
      throw new Error(String(url))
    }),
  )
  return render(
    <MemoryRouter>
      <CartProvider initialItems={[{ menuDiaId: 1, nombre: 'Café', precio: 20, cantidad: 1 }]}>
        <Checkout />
      </CartProvider>
    </MemoryRouter>,
  )
}

describe('checkout con corte y franjas', () => {
  it('avisa del cierre y no deja confirmar', async () => {
    montarCheckout({ abierto: false, horaCorte: '11:30', franjaMinutos: 15, cupoPorFranja: null, franjas: [] })
    expect(await screen.findByText(/cerraron a las 11:30/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirmar y pagar/i })).toBeDisabled()
  })

  it('muestra las franjas, bloquea las llenas y elegir una fija la hora', async () => {
    const llena = franja(60, true, 3)
    const libre = franja(90, false, 1)
    montarCheckout({ abierto: true, horaCorte: null, franjaMinutos: 15, cupoPorFranja: 3, franjas: [llena, libre] })
    const botones = await screen.findAllByRole('button', { name: /franja llena|quedan/i })
    expect(botones).toHaveLength(2)
    expect(botones[0]).toBeDisabled()
    expect(botones[1]).toBeEnabled()
    expect(botones[1].getAttribute('aria-label')).toMatch(/quedan 2 lugares/)
    await userEvent.click(botones[1])
    expect(botones[1]).toHaveAttribute('aria-pressed', 'true')
    const campo = screen.getByLabelText(/hora de recogida/i) as HTMLInputElement
    expect(new Date(campo.value).getTime()).toBe(new Date(libre.inicio).getTime())
  })

  it('sin cupo configurado no muestra franjas y el pedido sigue disponible', async () => {
    montarCheckout({ abierto: true, horaCorte: null, franjaMinutos: 15, cupoPorFranja: null, franjas: [franja(60)] })
    await screen.findByRole('button', { name: /confirmar y pagar/i })
    expect(screen.queryByText(/franjas de recogida disponibles/i)).toBeNull()
  })

  it('si no se pueden consultar las franjas el checkout sigue funcionando', async () => {
    montarCheckout(null)
    expect(await screen.findByRole('button', { name: /confirmar y pagar/i })).toBeEnabled()
  })
})
