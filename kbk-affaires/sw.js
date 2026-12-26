/* KBK · Affaires — service worker : tout fonctionne hors ligne.
   Stratégie : on sert le cache tout de suite, et on le met à jour en arrière-plan. */
const V = 'kbk-affaires-v7';
const SHELL = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kbk-affaires-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())
    .then(() => self.clients.matchAll({type: 'window'})).then(l => l.forEach(c => c.url.includes('/kbk-affaires/') && c.navigate(c.url).catch(() => {}))));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(r, {ignoreSearch: true});
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (await c.match('index.html')) || Response.error();
  }));
});
