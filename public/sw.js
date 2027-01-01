// QuranPulse Service Worker — Offline-First Surah, Prayer Times & Audio Cache
const SW_VERSION = 'qp-sw-v1'
const DATA_CACHE = `${SW_VERSION}-data`
const MEDIA_CACHE = `${SW_VERSION}-media`

const PRECACHE_URLS = ['/', '/manifest.json', '/favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(DATA_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.startsWith(SW_VERSION))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

function isNeverCachePath(pathname) {
  return (
    pathname.startsWith('/api/ustaz-ai') ||
    pathname.startsWith('/api/tts') ||
    pathname.startsWith('/api/asr') ||
    pathname.startsWith('/api/semantic-search') ||
    pathname.startsWith('/_next/webpack-hmr') ||
    pathname.startsWith('/ws/')
  )
}

function isStaleWhileRevalidatePath(pathname) {
  return (
    pathname.startsWith('/api/quran/') ||
    pathname.startsWith('/api/jakim/solat') ||
    pathname.startsWith('/api/jakim/zones') ||
    pathname.startsWith('/iqra_json/')
  )
}

function isCacheFirstAsset(url) {
  if (url.origin === 'https://cdn.islamic.network' && url.pathname.includes('/quran/audio/')) {
    return true
  }
  return (
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/audio/')
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return
  if (url.origin === self.location.origin && isNeverCachePath(url.pathname)) return

  // CacheFirst for static icons/assets and downloaded Qari MP3 audio
  if (isCacheFirstAsset(url)) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        if (cached) return cached
        const response = await fetch(request)
        if (response && (response.ok || response.type === 'opaque')) {
          cache.put(request, response.clone()).catch(() => undefined)
        }
        return response
      })
    )
    return
  }

  // StaleWhileRevalidate for Quran, JAKIM prayer schedules, and Iqra JSON pages
  if (url.origin === self.location.origin && isStaleWhileRevalidatePath(url.pathname)) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone()).catch(() => undefined)
            }
            return response
          })
          .catch(() => cached)

        return cached || networkPromise
      })
    )
  }
})
