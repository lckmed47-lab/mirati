// Mirati service worker: the app shell opens offline; data always comes fresh from Supabase.
const CACHE = 'mirati-v12'
const SHELL = ['./app/', './app/index.html', './manifest.webmanifest', './favicon.png', './logo.png', './icons/icon-192.png']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // Supabase, fonts: always network
  if (req.mode === 'navigate') {
    const key = url.pathname.includes('/app/') ? './app/index.html' : null
    if (!key) return
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); return res }).catch(() => caches.match(key)))
    return
  }
  if (/\/(assets|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) } return res })))
  }
})
