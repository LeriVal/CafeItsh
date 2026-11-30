import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi, afterEach } from 'vitest'
import AppShell from '../src/components/AppShell'
import { BottomBarCliente } from '../src/components/BottomBar'
import ProtectedRoute from '../src/components/ProtectedRoute'
import { AuthProvider } from '../src/lib/auth'
import { CartProvider } from '../src/lib/carrito'

function mockAuth(rol = 'usuario') {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown) => {
      const u = String(url)
      if (u.includes('/api/auth/me')) {
        return {
          ok: true,
          json: async () => ({
            usuario: { id: 9, nombre: 'Alu', correo: 'a@itsh.edu.mx', rol },
          }),
        }
      }
      if (u.includes('/api/avisos')) {
        return {
          ok: true,
          json: async () => ({
            avisos: [{ id: 1, pedidoId: 5, numero: 'A-1', tipo: 'pedido_listo', leida: false, fecha: '' }],
          }),
        }
      }
      throw new Error(u)
    }),
  )
}

function renderShell(barra?: React.ReactNode) {
  localStorage.setItem('itsh.token', 'tok')
  return render(
    <MemoryRouter initialEntries={['/menu']}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/login" element={<p>PÁGINA ENTRAR</p>} />
            <Route path="/menu" element={<AppShell barra={barra}><p>CONTENIDO</p></AppShell>} />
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

describe('navegación', () => {
  it('drawer abre con secciones y cierra sesión a /login', async () => {
    const user = userEvent.setup()
    mockAuth()
    renderShell()
    await waitFor(() => {
      expect(screen.getByText('CONTENIDO')).toBeInTheDocument()
    })
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    expect(screen.getByText('Menú del día')).toBeInTheDocument()
    expect(screen.getByText('Mis pedidos')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await waitFor(() => {
      expect(screen.getByText('PÁGINA ENTRAR')).toBeInTheDocument()
    })
    expect(localStorage.getItem('itsh.token')).toBeNull()
  })

  it('bottom bar de cliente muestra badge de listos', async () => {
    mockAuth()
    renderShell(<BottomBarCliente />)
    expect(await screen.findByLabelText('1 listos para recoger')).toBeInTheDocument()
  })

  describe('menú lateral plegable por usuario', () => {
    function renderProtegido() {
      localStorage.setItem('itsh.token', 'tok')
      return render(
        <MemoryRouter initialEntries={['/menu']}>
          <AuthProvider>
            <CartProvider>
              <Routes>
                <Route
                  path="/menu"
                  element={
                    <ProtectedRoute allowed={['usuario']}>
                      <AppShell>
                        <p>CONTENIDO</p>
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </CartProvider>
          </AuthProvider>
        </MemoryRouter>,
      )
    }

    it('una cuenta nueva no hereda el menú plegado de otra cuenta', async () => {
      mockAuth()
      localStorage.setItem('menuLateralColapsado:7', '1') // otra persona lo plegó
      localStorage.setItem('menuLateralColapsado', '1') // clave global de la versión anterior
      renderProtegido()
      expect(await screen.findByRole('button', { name: 'Contraer menú lateral' })).toBeInTheDocument()
    })

    it('la misma cuenta conserva su preferencia de menú plegado', async () => {
      mockAuth()
      localStorage.setItem('menuLateralColapsado:9', '1') // el usuario 9 lo había plegado
      renderProtegido()
      expect(await screen.findByRole('button', { name: 'Expandir menú lateral' })).toBeInTheDocument()
    })
  })
})
