// Garde les fichiers de l’application (jamais les données) pour qu’elle s’ouvre sans réseau et l’explique.
const N = 'stock-1', F = ['/', '/style.css', '/police.css', '/police/atkinson-hyperlegible-next.woff2', '/commun.js', '/calc.js', '/etude.js', '/connexion.js', '/app.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(N).then(c => c.addAll(F))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== N).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !F.includes(u.pathname)) return;
  // Le réseau d’abord : une nouvelle version s’affiche toujours dès qu’il répond.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(N).then(c => c.put(u.pathname, k))); } return r; }).catch(async x => { const r = await caches.match(u.pathname); if (r) return r; throw x; }));
});
