import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MenuDia from '../src/pages/admin/MenuDia'

function mock(copiar: { ok: boolean; status?: number; body: unknown }) {
  const llamadas: Array<{ url: string; method?: string; body?: string }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init?: RequestInit) => {
      const u = String(url)
      llamadas.push({ url: u, method: init?.method, body: init?.body as string | undefined })
      if (u.includes('/api/menu/copiar')) {
        return { ok: copiar.ok, status: copiar.status ?? 201, json: async () => copiar.body }
      }
      if (u.includes('/api/menu')) return { ok: true, status: 200, json: async () => ({ fecha: 'x', lineas: [] }) }
      if (u.includes('/api/platillos')) return { ok: true, status: 200, json: async () => ({ platillos: [] }) }
      throw new Error(u)
    }),
  )
  return llamadas
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('copiar el menú del último día', () => {
  it('envía la fecha y avisa cuántos platillos se copiaron', async () => {
    const llamadas = mock({ ok: true, body: { desde: '2026-11-28', copiadas: 8, omitidas: 0, lineas: [] } })
    render(<MenuDia />)
    await userEvent.click(await screen.findByRole('button', { name: /copiar el menú del último día/i }))
    expect(await screen.findByText('Se copiaron 8 platillos del menú del 2026-11-28')).toBeInTheDocument()
    const post = llamadas.find((l) => l.url.includes('/api/menu/copiar'))
    expect(post?.method).toBe('POST')
    expect(JSON.parse(post?.body ?? '{}')).toHaveProperty('fecha')
  })

  it('muestra el error cuando no hay un menú anterior', async () => {
    mock({
      ok: false,
      status: 404,
      body: { error: { code: 'NOT_FOUND', message: 'No hay un menú anterior para copiar' } },
    })
    render(<MenuDia />)
    await userEvent.click(await screen.findByRole('button', { name: /copiar el menú del último día/i }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('No hay un menú anterior para copiar')
    })
  })
})
