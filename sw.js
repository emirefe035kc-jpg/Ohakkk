// Kuytu: çevrimdışı açılış ve çok çekirdekli çalışma için gereken başlıklar.
const DEPO = 'kuytu-1';
self.addEventListener('install', e => e.waitUntil(caches.open(DEPO).then(c => c.addAll(['./', 'icon.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('kuytu-') && x !== DEPO).map(x => caches.delete(x)))).then(() => self.clients.claim())));

function yalit(r) {
  if (r.type === 'opaque' || r.type === 'opaqueredirect') return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {               // sayfa: önce ağ, yoksa depo
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(DEPO).then(c => c.put(e.request.mode === 'navigate' ? './' : e.request, k))) }
      return yalit(r);
    }).catch(async h => { const r = await caches.match(e.request.mode === 'navigate' ? './' : e.request); if (r) return yalit(r); throw h }));
  } else if (u.hostname === 'cdn.jsdelivr.net') {   // motor: sürümü sabit, önce depo
    e.respondWith(caches.match(u.href).then(d => d || fetch(u.href, { mode: 'cors' }).then(r => {
      if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(DEPO).then(c => c.put(u.href, k))) }
      return r;
    })));
  }
});
