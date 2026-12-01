import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../src/lib/auth'
import Login from '../src/pages/auth/Login'
import OlvideContrasena from '../src/pages/auth/OlvideContrasena'
import Restablecer from '../src/pages/auth/Restablecer'
import Usuarios from '../src/pages/admin/Usuarios'

function respuesta(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}

function montar(inicial: string, impl: (url: string, init?: RequestInit) => unknown) {
  const llamadas: Array<{ url: string; body: unknown }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init?: RequestInit) => {
      llamadas.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null })
      return impl(String(url), init)
    }),
  )
  render(
    <MemoryRouter initialEntries={[inicial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
          <Route path="/restablecer" element={<Restablecer />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
  return llamadas
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('recuperar contraseña', () => {
  it('el login ofrece el enlace para recuperarla', async () => {
    montar('/login', () => respuesta(200, {}))
    await userEvent.click(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' }))
    expect(await screen.findByRole('heading', { name: 'Recupera tu contraseña' })).toBeInTheDocument()
  })

  it('pide el correo y muestra siempre el mismo mensaje', async () => {
    const llamadas = montar('/olvide-contrasena', () =>
      respuesta(202, { mensaje: 'Si el correo corresponde a una cuenta, te enviamos un enlace.' }),
    )
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@itsh.edu.mx')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Si el correo corresponde a una cuenta')
    expect(llamadas[0].url).toContain('/api/auth/olvide-contrasena')
    expect(llamadas[0].body).toEqual({ correo: 'ana@itsh.edu.mx' })
  })

  it('muestra el error de formato del correo', async () => {
    montar('/olvide-contrasena', () =>
      respuesta(400, { error: { code: 'VALIDATION_ERROR', message: 'El correo no es válido' } }),
    )
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('El correo no es válido')
  })

  it('cambia la contraseña con el token del enlace', async () => {
    const llamadas = montar('/restablecer?token=abc123abc123abc123abc123', () =>
      respuesta(200, { mensaje: 'Tu contraseña se cambió; ya puedes iniciar sesión' }),
    )
    await userEvent.type(screen.getByLabelText(/contraseña nueva/i), 'NuevaClave2026')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave2026')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByRole('status')).toHaveTextContent('ya puedes iniciar sesión')
    expect(llamadas[0].body).toEqual({ token: 'abc123abc123abc123abc123', password: 'NuevaClave2026' })
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('valida longitud y coincidencia antes de llamar a la API', async () => {
    const llamadas = montar('/restablecer?token=abc123abc123abc123abc123', () => respuesta(200, {}))
    await userEvent.type(screen.getByLabelText(/contraseña nueva/i), 'corta')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'corta')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('al menos 8 caracteres')
    await userEvent.clear(screen.getByLabelText(/contraseña nueva/i))
    await userEvent.type(screen.getByLabelText(/contraseña nueva/i), 'NuevaClave2026')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden')
    expect(llamadas).toHaveLength(0)
  })

  it('un enlace vencido ofrece pedir uno nuevo', async () => {
    montar('/restablecer?token=abc123abc123abc123abc123', () =>
      respuesta(400, { error: { code: 'TOKEN_INVALIDO', message: 'El enlace no es válido o ya venció; solicita uno nuevo' } }),
    )
    await userEvent.type(screen.getByLabelText(/contraseña nueva/i), 'NuevaClave2026')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave2026')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ya venció')
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toBeInTheDocument()
  })

  it('sin token en la dirección pide un enlace nuevo', async () => {
    montar('/restablecer', () => respuesta(200, {}))
    expect(await screen.findByRole('link', { name: 'Pedir un enlace nuevo' })).toBeInTheDocument()
  })
})

describe('el administrador genera el enlace', () => {
  it('muestra el enlace para entregarlo en persona', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: unknown, init?: RequestInit) => {
        const u = String(url)
        if (u.includes('/restablecer') && init?.method === 'POST') {
          return respuesta(200, {
            enlace: 'https://cafe.example/restablecer?token=XYZ',
            expiraEn: new Date(Date.now() + 3600_000).toISOString(),
          })
        }
        return respuesta(200, {
          usuarios: [
            { id: 4, nombre: 'Marcos', correo: 'm@itsh.edu.mx', rol: 'usuario', activo: true },
            { id: 5, nombre: 'Baja', correo: 'b@itsh.edu.mx', rol: 'usuario', activo: false },
          ],
        })
      }),
    )
    render(<Usuarios />)
    // La cuenta deshabilitada no ofrece enlace.
    await screen.findByText('Marcos')
    expect(screen.queryByRole('button', { name: /enlace de recuperación para Baja/i })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /enlace de recuperación para Marcos/i }))
    const campo = (await screen.findByLabelText('Enlace de recuperación', { selector: 'input' })) as HTMLInputElement
    expect(campo.value).toBe('https://cafe.example/restablecer?token=XYZ')
    expect(screen.getByText(/entrégaselo en persona/i)).toBeInTheDocument()
  })
})
