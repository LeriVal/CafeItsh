import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../src/lib/auth'
import Login from '../src/pages/auth/Login'
import Register from '../src/pages/auth/Register'
import AvisoPrivacidad from '../src/pages/auth/AvisoPrivacidad'

interface Llamada {
  url: string
  body: Record<string, unknown> | null
}

function respuesta(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}

/** Simula la API; `loginAviso` hace que el login responda AVISO_PENDIENTE. */
function mockApi(opts: { loginAviso?: boolean; aceptarInvalido?: boolean } = {}) {
  const llamadas: Llamada[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init?: RequestInit) => {
      const u = String(url)
      llamadas.push({ url: u, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (u.endsWith('/api/auth/register')) {
        return respuesta(201, { usuario: { id: 1, nombre: 'Ana', correo: 'a@itsh.edu.mx', rol: 'usuario' } })
      }
      if (u.endsWith('/api/auth/login')) {
        return opts.loginAviso
          ? respuesta(403, { error: { code: 'AVISO_PENDIENTE', message: 'Debes aceptar el aviso' } })
          : respuesta(200, { token: 't', usuario: { id: 1, nombre: 'Ana', correo: 'a@itsh.edu.mx', rol: 'usuario' } })
      }
      if (u.endsWith('/api/auth/aceptar-aviso')) {
        if (opts.aceptarInvalido) {
          return respuesta(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña inválidos' } })
        }
        return respuesta(200, {
          token: 't',
          usuario: { id: 1, nombre: 'Ana', correo: 'a@itsh.edu.mx', rol: 'usuario' },
        })
      }
      if (u.endsWith('/api/auth/rechazar-aviso')) return respuesta(204, null)
      throw new Error(u)
    }),
  )
  return llamadas
}

function renderApp(inicial: string) {
  return render(
    <MemoryRouter initialEntries={[inicial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/aviso-privacidad" element={<AvisoPrivacidad />} />
          <Route path="/menu" element={<p>PÁGINA MENÚ</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function llenarRegistro() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/^Nombre/), 'Ana')
  await user.type(screen.getByLabelText(/^Correo/), 'a@itsh.edu.mx')
  await user.type(screen.getByLabelText(/^Contraseña/), 'Clave1234')
  await user.click(screen.getByRole('button', { name: /crear cuenta/i }))
  return user
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('aviso de privacidad', () => {
  it('tras registrarse muestra el aviso y no abre sesión hasta aceptar', async () => {
    mockApi()
    renderApp('/registro')
    await llenarRegistro()
    expect(await screen.findByRole('heading', { name: /aviso de privacidad/i })).toBeTruthy()
    expect(localStorage.getItem('itsh.token')).toBeNull()
    expect(screen.queryByText('PÁGINA MENÚ')).toBeNull()
  })

  it('el botón de aceptar permanece deshabilitado hasta marcar la casilla', async () => {
    mockApi()
    renderApp('/registro')
    const user = await llenarRegistro()
    const boton = await screen.findByRole('button', { name: /aceptar y continuar/i })
    expect((boton as HTMLButtonElement).disabled).toBe(true)
    await user.click(screen.getByRole('checkbox'))
    expect((boton as HTMLButtonElement).disabled).toBe(false)
  })

  it('al aceptar se envía la versión vigente y se entra al sistema', async () => {
    const llamadas = mockApi()
    renderApp('/registro')
    const user = await llenarRegistro()
    await user.click(await screen.findByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /aceptar y continuar/i }))
    expect(await screen.findByText('PÁGINA MENÚ')).toBeTruthy()
    const acepta = llamadas.find((l) => l.url.endsWith('/aceptar-aviso'))
    expect(acepta?.body).toMatchObject({ correo: 'a@itsh.edu.mx', version: '1.0' })
    expect(localStorage.getItem('itsh.token')).toBe('t')
  })

  it('al rechazar se descarta la cuenta y no hay sesión', async () => {
    const llamadas = mockApi()
    renderApp('/registro')
    const user = await llenarRegistro()
    await user.click(await screen.findByRole('button', { name: /no acepto/i }))
    expect(await screen.findByText(/no se creó tu cuenta/i)).toBeTruthy()
    expect(llamadas.some((l) => l.url.endsWith('/rechazar-aviso'))).toBe(true)
    expect(localStorage.getItem('itsh.token')).toBeNull()
  })

  it('FR-037: si el correo ya tenía cuenta no se revela y se ofrece iniciar sesión', async () => {
    mockApi({ aceptarInvalido: true })
    renderApp('/registro')
    const user = await llenarRegistro()
    await user.click(await screen.findByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /aceptar y continuar/i }))
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/ya tienes una cuenta con este correo, inicia sesión/i)
    expect(alerta.textContent).not.toMatch(/ya está registrado/i)
    await user.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByRole('button', { name: /crear cuenta/i })).toBeTruthy()
  })

  it('un login con aviso pendiente muestra el aviso en lugar de entrar', async () => {
    mockApi({ loginAviso: true })
    renderApp('/login')
    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/^Correo/), 'a@itsh.edu.mx')
    await user.type(screen.getByLabelText(/^Contraseña/), 'Clave1234')
    await user.click(screen.getByRole('button', { name: /entrar/i }))
    expect(await screen.findByRole('button', { name: /aceptar y continuar/i })).toBeTruthy()
    expect(localStorage.getItem('itsh.token')).toBeNull()
  })

  it('el aviso se puede consultar sin sesión en /aviso-privacidad', () => {
    renderApp('/aviso-privacidad')
    expect(screen.getByRole('heading', { name: /aviso de privacidad/i })).toBeTruthy()
    expect(screen.getByText(/derechos de acceso, rectificación, cancelación y oposición/i)).toBeTruthy()
  })
})
