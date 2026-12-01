import { afterEach, describe, expect, it, vi } from 'vitest'
import { estadoPush } from '../src/lib/push'
import { esIosSinInstalar } from '../src/lib/pwa'

const UA_CHROME_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1'
const UA_SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const UA_CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

function simular(userAgent: string, instalada = false) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: instalada && q.includes('standalone') }))
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('iPhone y notificaciones push', () => {
  it('Chrome en iPhone cuenta como iPhone sin instalar (usa el motor de Safari)', () => {
    simular(UA_CHROME_IPHONE)
    expect(esIosSinInstalar()).toBe(true)
  })

  it('Safari en iPhone también', () => {
    simular(UA_SAFARI_IPHONE)
    expect(esIosSinInstalar()).toBe(true)
  })

  it('con la app instalada en la pantalla de inicio ya no se pide instalar', () => {
    simular(UA_SAFARI_IPHONE, true)
    expect(esIosSinInstalar()).toBe(false)
  })

  it('una computadora no es iPhone', () => {
    simular(UA_CHROME_WINDOWS)
    expect(esIosSinInstalar()).toBe(false)
  })

  it('en iPhone sin instalar el estado explica que hay que instalar la app', async () => {
    simular(UA_CHROME_IPHONE)
    expect(await estadoPush()).toBe('ios_instalar')
  })

  it('sin soporte de push en una computadora el aviso sigue oculto', async () => {
    simular(UA_CHROME_WINDOWS)
    // jsdom no trae serviceWorker ni PushManager.
    expect(await estadoPush()).toBe('no_soportado')
  })
})
