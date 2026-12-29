// Garde la page ouvrable sans réseau, à la salle par exemple. Les données passent toujours par /api, jamais par ce cache.
const C = 'sport-1'
addEventListener('install', () => skipWaiting())
addEventListener('activate', (e) => e.waitUntil(clients.claim()))
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return
  const garde = (r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then((k) => k.put(e.request, c))) } return r }
  e.respondWith(u.pathname.startsWith('/assets/')
    ? caches.match(e.request).then((r) => r ?? fetch(e.request).then(garde))
    : fetch(e.request).then(garde).catch(async () => (await caches.match(e.request)) ?? Response.error()))
})
