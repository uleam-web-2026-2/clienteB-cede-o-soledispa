const CACHE_NAME = 'roses-lolas-v3'
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/privacidad.html',
  '/roses-lolas-logo.jpeg',
  '/icons/roses-lolas-192.png',
  '/icons/roses-lolas-512.png',
]

async function guardarBase() {
  const cache = await caches.open(CACHE_NAME)
  await cache.addAll(APP_SHELL)

  const htmlResponse = await cache.match('/')
  if (!htmlResponse) return
  const html = await htmlResponse.text()
  const assets = html.match(/\/assets\/[^"]+/g) ?? []
  await cache.addAll(assets)
}

self.addEventListener('install', (event) => {
  event.waitUntil(guardarBase())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres
          .filter((nombre) => nombre !== CACHE_NAME)
          .map((nombre) => caches.delete(nombre)),
      ),
    ).then(() => self.clients.claim()),
  )
})

async function primeroCache(peticion) {
  const guardada = await caches.match(peticion, { ignoreVary: true })
  return guardada ?? traerYGuardar(peticion)
}

async function primeroRed(peticion, alternativa = peticion) {
  try {
    return await traerYGuardar(peticion)
  } catch {
    const guardada = await caches.match(alternativa, { ignoreVary: true })
    return guardada ?? Response.error()
  }
}

async function traerYGuardar(peticion) {
  const respuesta = await fetch(peticion)
  if (respuesta.ok) {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(peticion, respuesta.clone())
  }
  return respuesta
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return

  const url = new URL(event.request.url)
  if (url.pathname.endsWith('/modulo-pago.js')) return
  if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/auth/v1/') ||
      url.hostname.includes('supabase.co') || url.pathname.includes('supabase.co/functions')) return

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(primeroCache(event.request))
  } else {
    const alternativa = event.request.mode === 'navigate'
      ? new Request(new URL('/', self.location.origin))
      : event.request
    event.respondWith(primeroRed(event.request, alternativa))
  }
})
