// Network first, cache as fallback, so Telan still opens without a signal.
const CACHE = 'telan'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone()
        if (res.ok) e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)))
        return res
      })
      .catch(async () => (await caches.match(e.request)) ?? Response.error()),
  )
})
