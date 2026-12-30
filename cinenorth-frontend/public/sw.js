// CineNorth Service Worker — cache-first for static assets, network-first for API
const CACHE = 'cinenorth-v1'
const STATIC_EXTS = ['.js', '.css', '.woff2', '.woff', '.ttf', '.svg', '.png', '.webp', '.ico']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(['./', './manifest.json', './favicon.svg']).catch(() => {}),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET and cross-origin requests
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // API calls — network first, no cache
  if (url.pathname.startsWith('/api/')) return

  // Static assets — cache first
  const isStatic = STATIC_EXTS.some((ext) => url.pathname.endsWith(ext))
  if (isStatic) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((res) => {
            const clone = res.clone()
            caches.open(CACHE).then((c) => c.put(request, clone))
            return res
          }),
      ),
    )
    return
  }

  // HTML navigation — network first, fall back to cached index
  event.respondWith(
    fetch(request).catch(() => caches.match('./') ?? Response.error()),
  )
})
