/*
 * Minimal, explicit service worker. Online-first: every request goes to the
 * network unless it is a static, cache-safe asset.
 *
 * Never cached:
 * - API responses (/api/*, tRPC), Payload admin pages and authenticated
 *   server-rendered responses.
 * - Anything not matching the prefixes below.
 */

const CACHE_NAME = 'static-v1'

const CACHEABLE_PREFIXES = ['/_next/static/', '/icons/', '/manifest.webmanifest']

self.addEventListener('install', () => {
  // No precaching; activate immediately.
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from older deployments.
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (!CACHEABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return

  // Stale-while-revalidate for hashed static assets only.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request)
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            cache.put(request, response.clone())
          }
          return response
        })
        // Offline: use the cached copy, or a network error when there is none.
        .catch(() => cached ?? Response.error())

      return cached ?? network
    }),
  )
})
