// Immer zuerst aus dem Netz, damit jede neue Version sofort ankommt.
// Der Cache dient nur als Ersatz, wenn das Gerät offline ist.
// Beim Aktivieren werden alle älteren Caches gelöscht (auch der der alten Cache-first-Version).
const C = 'ffz-check-v4';
const A = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'];
const CDN = 'cdnjs.cloudflare.com';

self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => c.addAll(A.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.pathname.endsWith('/version.json')) return; // nie aus dem Cache

  // QR-Bibliothek: ändert sich nie, aus dem Cache sobald einmal geladen
  if (u.hostname === CDN) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const c = r.clone(); caches.open(C).then(x => x.put(req, c)); return r;
    })));
    return;
  }
  if (u.origin !== location.origin) return;

  const isPage = req.mode === 'navigate';
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(r => {
        if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(isPage ? './index.html' : req, c)); }
        return r;
      })
      .catch(() => caches.match(isPage ? './index.html' : req, { ignoreSearch: isPage }))
  );
});
