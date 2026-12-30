/* AB (/manage/) — service worker.
   - the app opens even without network: its files are taken from the network first (so a new version
     is there at once), and from the phone when the network is slow or missing;
   - « Partager › AB » from the gallery or YouTube: what is shared waits here until the app takes it.
   Only the app's own files are kept, never GitHub's answers nor the key. */
const V = 'ab-v10', SHARE = 'ab-share';
const SHELL = ['/manage/', '/manage/app.css?v=4', '/manage/app.js?v=3', '/manage/manage.js?v=18', '/manage/links.js?v=3', '/manage/studio.js?v=7',
  '/compteur/admin-sync.js?v=2', '/kbk-affaires/auto-sync.js?v=1', '/manage/icons/logo-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^ab-v/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function share(req) {
  try {
    const f = await req.formData(), c = await caches.open(SHARE);
    for (const k of await c.keys()) await c.delete(k);
    const files = f.getAll('files').filter(x => x && x.size);
    for (let i = 0; i < files.length; i++) await c.put('/manage/shared/' + i, new Response(files[i], { headers: { 'Content-Type': files[i].type || 'image/jpeg' } }));
    await c.put('/manage/shared/meta', new Response(JSON.stringify({ n: files.length, title: f.get('title') || '', text: f.get('text') || '', url: f.get('url') || '' })));
  } catch (e) {}
  return Response.redirect('/manage/?go=shared', 303);
}
async function netFirst(req, key) {
  const c = await caches.open(V), hit = await c.match(key);
  const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  if (!hit) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]).then(r => (r && r.ok ? r : hit));
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin === location.origin && u.pathname === '/manage/share' && r.method === 'POST') return e.respondWith(share(r));
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    return e.respondWith(caches.open('ab-fonts').then(async c => (await c.match(r)) || fetch(r).then(x => { if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; })));
  }
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate' && (u.pathname === '/manage/' || u.pathname === '/manage/index.html')) return e.respondWith(netFirst('/manage/', '/manage/'));
  if (SHELL.includes(u.pathname + u.search)) e.respondWith(netFirst(r, u.pathname + u.search));
});
