// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { claveABytes } from '../src/lib/push'

const publico = path.resolve(__dirname, '..', 'public')
const leer = (archivo: string) => readFileSync(path.join(publico, archivo))

describe('manifiesto de la PWA', () => {
  const manifiesto = JSON.parse(leer('manifest.webmanifest').toString('utf8')) as {
    name: string
    short_name: string
    start_url: string
    scope: string
    display: string
    lang: string
    theme_color: string
    background_color: string
    icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>
  }

  it('es instalable: nombre, pantalla propia, inicio y colores de la marca', () => {
    expect(manifiesto.name).toMatch(/Cafetería ITSH/)
    expect(manifiesto.short_name.length).toBeLessThanOrEqual(15)
    expect(manifiesto.display).toBe('standalone')
    expect(manifiesto.scope).toBe('/')
    expect(manifiesto.start_url.startsWith('/')).toBe(true)
    expect(manifiesto.lang).toBe('es-MX')
    expect(manifiesto.theme_color).toBe('#3b2416')
    expect(manifiesto.background_color).toBe('#f7f1ea')
  })

  it('declara iconos de 192 y 512 px y uno maskable, y los archivos existen con ese tamaño', () => {
    const tamanos = manifiesto.icons.map((i) => i.sizes)
    expect(tamanos).toContain('192x192')
    expect(tamanos).toContain('512x512')
    expect(manifiesto.icons.some((i) => i.purpose === 'maskable')).toBe(true)
    for (const icono of manifiesto.icons) {
      const png = leer(icono.src.replace(/^\//, ''))
      expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) // firma PNG
      const ancho = png.readUInt32BE(16)
      const alto = png.readUInt32BE(20)
      expect(`${ancho}x${alto}`).toBe(icono.sizes)
    }
  })

  it('index.html enlaza el manifiesto, el icono de iOS y el color del tema', () => {
    const html = readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8')
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(html).toContain('name="theme-color" content="#3b2416"')
  })

  it('hay una pantalla propia sin conexión', () => {
    const html = leer('offline.html').toString('utf8')
    expect(html).toContain('Sin conexión')
    expect(html).toContain('Reintentar')
  })
})

describe('clave VAPID a bytes', () => {
  it('convierte base64 URL-safe en los bytes que pide el navegador', () => {
    // "hola" = aG9sYQ en base64 sin relleno
    expect([...claveABytes('aG9sYQ')]).toEqual([104, 111, 108, 97])
    // '-' y '_' sustituyen a '+' y '/'
    expect([...claveABytes('-_8')]).toEqual([251, 255])
  })
})

/** Carga public/sw.js en un entorno de service worker simulado. */
function cargarSw() {
  const manejadores = new Map<string, (e: unknown) => void>()
  const almacenes = new Map<string, Map<string, unknown>>()
  const abiertas: string[] = []
  const mostradas: Array<{ titulo: string; opciones: { body: string; data: { url: string }; tag: string } }> = []
  const ventanasAbiertas: string[] = []
  let ventanas: Array<{ url: string; focus: () => Promise<{ navigate: (u: string) => Promise<void> }> }> = []
  const navegaciones: string[] = []

  const cacheDe = (nombre: string) => {
    if (!almacenes.has(nombre)) almacenes.set(nombre, new Map())
    const mapa = almacenes.get(nombre)!
    return {
      addAll: async (urls: string[]) => urls.forEach((u) => mapa.set(new URL(u, 'https://app.test').pathname, `contenido de ${u}`)),
      match: async (peticion: string | { url: string }) =>
        mapa.get(new URL(typeof peticion === 'string' ? peticion : peticion.url, 'https://app.test').pathname),
      put: async (peticion: { url: string }, respuesta: unknown) => {
        mapa.set(new URL(peticion.url).pathname, respuesta)
      },
    }
  }

  const caches = {
    open: async (nombre: string) => {
      abiertas.push(nombre)
      return cacheDe(nombre)
    },
    match: async (peticion: string | { url: string }) => {
      for (const nombre of almacenes.keys()) {
        const r = await cacheDe(nombre).match(peticion)
        if (r !== undefined) return r
      }
      return undefined
    },
    keys: async () => [...almacenes.keys()],
    delete: async (nombre: string) => almacenes.delete(nombre),
  }

  let redDisponible = true
  const llamadasRed: string[] = []
  const sandbox = {
    self: {
      location: { origin: 'https://app.test' },
      addEventListener: (tipo: string, fn: (e: unknown) => void) => manejadores.set(tipo, fn),
      skipWaiting: vi.fn(async () => undefined),
      clients: {
        claim: vi.fn(async () => undefined),
        matchAll: async () => ventanas,
        openWindow: async (u: string) => {
          ventanasAbiertas.push(u)
        },
      },
      registration: {
        showNotification: async (titulo: string, opciones: { body: string; data: { url: string }; tag: string }) => {
          mostradas.push({ titulo, opciones })
        },
      },
    },
    caches,
    fetch: async (peticion: { url: string }) => {
      llamadasRed.push(peticion.url)
      if (!redDisponible) throw new Error('sin red')
      return { ok: true, clone: () => ({ ok: true, copia: true }), cuerpo: `red:${peticion.url}` }
    },
    Response: { error: () => ({ error: true }) },
    URL,
  }
  vm.createContext(sandbox)
  vm.runInContext(readFileSync(path.join(publico, 'sw.js'), 'utf8').replaceAll('__BUILD_ID__', 'v1'), sandbox)

  /** Dispara 'fetch' y devuelve la respuesta si el SW la tomó, o undefined si la dejó pasar. */
  async function pedir(url: string, opciones: { method?: string; mode?: string } = {}) {
    let respuesta: Promise<unknown> | undefined
    manejadores.get('fetch')!({
      request: { url, method: opciones.method ?? 'GET', mode: opciones.mode ?? 'cors' },
      respondWith: (p: Promise<unknown>) => {
        respuesta = p
      },
    })
    return respuesta === undefined ? undefined : await respuesta
  }

  async function evento(tipo: string, extra: Record<string, unknown> = {}) {
    let espera: Promise<unknown> = Promise.resolve()
    manejadores.get(tipo)!({ waitUntil: (p: Promise<unknown>) => (espera = p), ...extra })
    await espera
  }

  return {
    almacenes,
    abiertas,
    mostradas,
    ventanasAbiertas,
    navegaciones,
    llamadasRed,
    sandbox,
    pedir,
    evento,
    sinRed: () => {
      redDisponible = false
    },
    conVentanas: (lista: string[]) => {
      ventanas = lista.map((url) => ({
        url,
        focus: async () => ({ navigate: async (u: string) => void navegaciones.push(u) }),
      }))
    },
  }
}

describe('service worker', () => {
  it('al instalarse precarga la pantalla sin conexión y se activa de inmediato', async () => {
    const sw = cargarSw()
    await sw.evento('install')
    expect(sw.almacenes.get('cafeteria-base-v1')?.has('/offline.html')).toBe(true)
    expect(sw.sandbox.self.skipWaiting).toHaveBeenCalled()
  })

  it('al activarse borra las cachés de versiones anteriores y toma el control', async () => {
    const sw = cargarSw()
    sw.almacenes.set('cafeteria-base-viejo', new Map())
    sw.almacenes.set('cafeteria-assets-viejo', new Map())
    sw.almacenes.set('cafeteria-base-v1', new Map())
    sw.almacenes.set('otra-app-cache', new Map())
    await sw.evento('activate')
    expect([...sw.almacenes.keys()].sort()).toEqual(['cafeteria-base-v1', 'otra-app-cache'])
    expect(sw.sandbox.self.clients.claim).toHaveBeenCalled()
  })

  it('una navegación sin internet muestra la pantalla sin conexión', async () => {
    const sw = cargarSw()
    await sw.evento('install')
    sw.sinRed()
    const r = await sw.pedir('https://app.test/menu', { mode: 'navigate' })
    expect(r).toBe('contenido de /offline.html')
  })

  it('con internet las navegaciones van a la red', async () => {
    const sw = cargarSw()
    await sw.evento('install')
    const r = (await sw.pedir('https://app.test/menu', { mode: 'navigate' })) as { cuerpo: string }
    expect(r.cuerpo).toBe('red:https://app.test/menu')
  })

  it('guarda en caché los recursos con hash y los sirve sin ir a la red', async () => {
    const sw = cargarSw()
    await sw.pedir('https://app.test/assets/index-abc123.js')
    expect(sw.almacenes.get('cafeteria-assets-v1')?.has('/assets/index-abc123.js')).toBe(true)
    sw.llamadasRed.length = 0
    sw.sinRed()
    const r = await sw.pedir('https://app.test/assets/index-abc123.js')
    expect(r).toEqual({ ok: true, copia: true })
    expect(sw.llamadasRed).toHaveLength(0)
  })

  it('FR-038: nunca intercepta ni guarda la API, ni otros orígenes, ni peticiones que no son GET', async () => {
    const sw = cargarSw()
    await sw.evento('install')
    expect(await sw.pedir('https://api.cafe.test/api/pedidos/mios')).toBeUndefined() // otro origen
    expect(await sw.pedir('https://app.test/api/pedidos/mios')).toBeUndefined() // ruta de API en el mismo origen
    expect(await sw.pedir('https://app.test/menu', { method: 'POST' })).toBeUndefined()
    expect(await sw.pedir('https://app.test/sw.js')).toBeUndefined()
    for (const mapa of sw.almacenes.values()) {
      for (const clave of mapa.keys()) expect(clave).not.toContain('/api/')
    }
  })

  it('muestra la notificación push de pedido listo', async () => {
    const sw = cargarSw()
    await sw.evento('push', {
      data: { json: () => ({ titulo: '¡Tu pedido está listo!', cuerpo: 'Pedido A-1: ya puedes pasar', url: '/mis-pedidos' }) },
    })
    expect(sw.mostradas).toHaveLength(1)
    expect(sw.mostradas[0].titulo).toBe('¡Tu pedido está listo!')
    expect(sw.mostradas[0].opciones.body).toBe('Pedido A-1: ya puedes pasar')
    expect(sw.mostradas[0].opciones.data.url).toBe('/mis-pedidos')
  })

  it('ignora una ruta externa en el aviso y usa la de Mis pedidos', async () => {
    const sw = cargarSw()
    await sw.evento('push', { data: { json: () => ({ titulo: 'x', cuerpo: 'y', url: 'https://malicioso.test/robo' }) } })
    expect(sw.mostradas[0].opciones.data.url).toBe('/mis-pedidos')
  })

  it('un push sin JSON válido igual muestra una notificación', async () => {
    const sw = cargarSw()
    await sw.evento('push', {
      data: {
        json: () => {
          throw new Error('no es JSON')
        },
        text: () => 'texto plano',
      },
    })
    expect(sw.mostradas[0].titulo).toBe('Cafetería ITSH')
    expect(sw.mostradas[0].opciones.body).toBe('texto plano')
  })

  it('al tocar la notificación abre la app en la ruta del aviso', async () => {
    const sw = cargarSw()
    const cerrada = vi.fn()
    await sw.evento('notificationclick', { notification: { close: cerrada, data: { url: '/mis-pedidos' } } })
    expect(cerrada).toHaveBeenCalled()
    expect(sw.ventanasAbiertas).toEqual(['/mis-pedidos'])
  })

  it('si la app ya está abierta, la enfoca y la lleva a la ruta del aviso', async () => {
    const sw = cargarSw()
    sw.conVentanas(['https://otro-sitio.test/', 'https://app.test/menu'])
    await sw.evento('notificationclick', { notification: { close: () => undefined, data: { url: '/mis-pedidos' } } })
    expect(sw.navegaciones).toEqual(['/mis-pedidos'])
    expect(sw.ventanasAbiertas).toEqual([])
  })
})
