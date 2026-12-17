// Network first, cache as fallback, so Telan still opens without a signal.
// The build fills in every file the app needs, so one visit is enough.
const FILES = []
const CACHE = 'telan'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))))
})
self.addEventListener('activate', (e) => e.waitUntil(tidy().then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  // There is one page, whatever follows the question mark. It is always checked with the server,
  // because an older copy would ask for files that a newer version has replaced.
  const page = e.request.mode === 'navigate', key = page ? './' : e.request
  e.respondWith(
    fetch(e.request, page ? { cache: 'no-cache' } : undefined)
      .then((res) => {
        const copy = res.clone()
        if (res.ok) e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)))
        return res
      })
      .catch(async () => (await caches.match(key, { ignoreVary: true })) ?? Response.error()),
  )
})

/** Drops the files of earlier versions. */
const tidy = async () => {
  const cache = await caches.open(CACHE), keep = FILES.map((f) => new URL(f, location.href).href)
  for (const r of await cache.keys()) if (!keep.includes(r.url)) await cache.delete(r)
}
