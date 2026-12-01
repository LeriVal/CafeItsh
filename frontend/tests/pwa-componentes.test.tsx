import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ActivarAvisos from '../src/components/ActivarAvisos'
import InstalarApp from '../src/components/InstalarApp'
import SinConexion from '../src/components/SinConexion'
import * as push from '../src/lib/push'

vi.mock('../src/lib/push', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/lib/push')>()
  return { ...original, estadoPush: vi.fn(), activarPush: vi.fn(), desactivarPush: vi.fn() }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('instalar la app', () => {
  it('no muestra nada mientras el navegador no ofrece instalarla', () => {
    const { container } = render(<InstalarApp />)
    expect(container).toBeEmptyDOMElement()
  })

  it('ofrece instalar cuando el navegador lo permite y lanza el aviso de instalación', async () => {
    render(<InstalarApp />)
    const prompt = vi.fn(async () => undefined)
    const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    })
    act(() => {
      window.dispatchEvent(evento)
    })
    const boton = await screen.findByRole('button', { name: /instalar app/i })
    expect(evento.defaultPrevented).toBe(true)
    await userEvent.click(boton)
    expect(prompt).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('button', { name: /instalar app/i })).toBeNull())
  })

  it('al terminar la instalación deja de ofrecerla', async () => {
    render(<InstalarApp />)
    const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(),
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    })
    act(() => {
      window.dispatchEvent(evento)
    })
    await screen.findByRole('button', { name: /instalar app/i })
    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })
    await waitFor(() => expect(screen.queryByRole('button', { name: /instalar app/i })).toBeNull())
  })
})

describe('aviso de sin conexión', () => {
  let enLinea = true
  beforeEach(() => {
    enLinea = true
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => enLinea)
  })

  it('aparece al perder internet y desaparece al recuperarlo', async () => {
    render(<SinConexion />)
    expect(screen.queryByRole('status')).toBeNull()
    act(() => {
      enLinea = false
      window.dispatchEvent(new Event('offline'))
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Sin conexión')
    act(() => {
      enLinea = true
      window.dispatchEvent(new Event('online'))
    })
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })
})

describe('activar avisos de pedido listo', () => {
  const estadoPush = vi.mocked(push.estadoPush)
  const activarPush = vi.mocked(push.activarPush)
  const desactivarPush = vi.mocked(push.desactivarPush)

  it('si el navegador no lo admite no muestra nada', async () => {
    estadoPush.mockResolvedValue('no_soportado')
    const { container } = render(<ActivarAvisos />)
    await waitFor(() => expect(estadoPush).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('en iPhone sin instalar explica cómo instalar la app en lugar de ocultar el aviso', async () => {
    estadoPush.mockResolvedValue('ios_instalar')
    render(<ActivarAvisos />)
    expect(await screen.findByText(/en iphone los avisos solo funcionan con la app instalada/i)).toBeInTheDocument()
    expect(screen.getByText(/agregar a pantalla de inicio/i)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('permite activarlos y pasa a mostrarlos como activos', async () => {
    estadoPush.mockResolvedValueOnce('inactivo').mockResolvedValue('activo')
    activarPush.mockResolvedValue(undefined)
    render(<ActivarAvisos />)
    await userEvent.click(await screen.findByRole('button', { name: 'Activar avisos' }))
    expect(activarPush).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('button', { name: 'Desactivar avisos' })).toBeInTheDocument()
    expect(screen.getByText(/aunque tengas la app cerrada/i)).toBeInTheDocument()
  })

  it('permite desactivarlos', async () => {
    estadoPush.mockResolvedValueOnce('activo').mockResolvedValue('inactivo')
    desactivarPush.mockResolvedValue(undefined)
    render(<ActivarAvisos />)
    await userEvent.click(await screen.findByRole('button', { name: 'Desactivar avisos' }))
    expect(desactivarPush).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('button', { name: 'Activar avisos' })).toBeInTheDocument()
  })

  it('muestra el motivo si no se pudo activar', async () => {
    estadoPush.mockResolvedValue('inactivo')
    activarPush.mockRejectedValue(new Error('Las notificaciones no están disponibles por ahora'))
    render(<ActivarAvisos />)
    await userEvent.click(await screen.findByRole('button', { name: 'Activar avisos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no están disponibles por ahora')
  })

  it('si las notificaciones están bloqueadas explica cómo habilitarlas', async () => {
    estadoPush.mockResolvedValue('bloqueado')
    render(<ActivarAvisos />)
    expect(await screen.findByText(/bloqueadas; actívalas en los ajustes/i)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
