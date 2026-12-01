/* Service worker de la PWA de Cafetería ITSH (FR-038, FR-032).
 *
 * Qué hace:
 *  - Pantalla propia sin conexión: si falla una navegación, muestra /offline.html.
 *  - Caché de los recursos estáticos con hash (/assets/*) para abrir más rápido.
 *  - Recibe las notificaciones push de "pedido listo" y abre la app al tocarlas.
 *
 * Qué NO hace, a propósito: no guarda en caché respuestas de la API ni datos de
 * pedidos. Las peticiones a otro origen (la API) ni siquiera pasan por aquí.
 *
 * __BUILD_ID__ lo sustituye el build (vite.config.ts) para renovar la caché en cada versión.
 */
const VERSION = '__BUILD_ID__'
const CACHE_BASE = 'cafeteria-base-' + VERSION
const CACHE_ASSETS = 'cafeteria-assets-' + VERSION
const PAGINA_OFFLINE = '/offline.html'
const PRECARGA = [PAGINA_OFFLINE, '/icon-192.png', '/icon-512.png', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_BASE)
      .then((cache) => cache.addAll(PRECARGA))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((n) => n.startsWith('cafeteria-') && n !== CACHE_BASE && n !== CACHE_ASSETS)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const peticion = event.request
  if (peticion.method !== 'GET') return
  const url = new URL(peticion.url)
  // Solo nuestro propio origen: la API (otro origen) y cualquier otro servicio quedan fuera.
  if (url.origin !== self.location.origin) return

  // Navegación: siempre a la red; sin conexión, la pantalla propia.
  if (peticion.mode === 'navigate') {
    event.respondWith(
      fetch(peticion).catch(() => caches.match(PAGINA_OFFLINE).then((r) => r || Response.error())),
    )
    return
  }

  // Recursos con hash del build: primero la caché (el nombre cambia cuando cambia el contenido).
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_ASSETS).then((cache) =>
        cache.match(peticion).then(
          (guardado) =>
            guardado ||
            fetch(peticion).then((respuesta) => {
              if (respuesta.ok) cache.put(peticion, respuesta.clone())
              return respuesta
            }),
        ),
      ),
    )
    return
  }

  // Íconos y manifiesto precargados: caché primero.
  if (PRECARGA.includes(url.pathname)) {
    event.respondWith(caches.match(peticion).then((r) => r || fetch(peticion)))
  }
  // Todo lo demás (p. ej. /sw.js) va directo a la red.
})

self.addEventListener('push', (event) => {
  let datos = {}
  try {
    datos = event.data ? event.data.json() : {}
  } catch (_) {
    datos = { cuerpo: event.data ? event.data.text() : '' }
  }
  const titulo = datos.titulo || 'Cafetería ITSH'
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: datos.cuerpo || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'pedido-listo',
      renotify: true,
      data: { url: typeof datos.url === 'string' && datos.url.startsWith('/') ? datos.url : '/mis-pedidos' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const destino = (event.notification.data && event.notification.data.url) || '/mis-pedidos'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        if (new URL(ventana.url).origin === self.location.origin && 'focus' in ventana) {
          return ventana.focus().then((v) => ('navigate' in v ? v.navigate(destino) : v))
        }
      }
      return self.clients.openWindow(destino)
    }),
  )
})
