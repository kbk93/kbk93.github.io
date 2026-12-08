/* Compteur — service worker : hors-ligne + rappels en arrière-plan */
const V = 'compteur-v1';
const SHELL = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const ext = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || u.hostname === 'js.puter.com';
  if (u.origin === location.origin) {
    // réseau d'abord pour avoir les mises à jour, cache si hors-ligne
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  } else if (ext) {
    e.respondWith(caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});

/* ---- rappels quand l'appli est fermée ---- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const clampDay = (y, m, d) => new Date(y, m, Math.min(d, new Date(y, m+1, 0).getDate()));
function occAfter(ev, from) {
  const b = parseD(ev.date);
  if (!ev.repeat || ev.repeat === 'none' || b >= from) return b;
  if (ev.repeat === 'yearly') { let c = clampDay(from.getFullYear(), b.getMonth(), b.getDate()); if (c < from) c = clampDay(from.getFullYear()+1, b.getMonth(), b.getDate()); return c; }
  if (ev.repeat === 'monthly') { let c = clampDay(from.getFullYear(), from.getMonth(), b.getDate()); if (c < from) c = clampDay(from.getFullYear(), from.getMonth()+1, b.getDate()); return c; }
  if (ev.repeat === 'weekly') { const k = Math.ceil(Math.round((from - b) / 864e5) / 7); return new Date(b.getFullYear(), b.getMonth(), b.getDate() + 7*k); }
  return b;
}
function db() { return new Promise((res, rej) => { const r = indexedDB.open('compteur', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function get(k) { const d = await db(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); }
async function set(k, v) { const d = await db(); return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); }
const fmt = new Intl.DateTimeFormat('fr-FR', {weekday:'long', day:'numeric', month:'long'});

async function check() {
  const list = (await get('snap')) || [], shown = (await get('shown')) || {}, now = Date.now();
  const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const y = new Date(t); y.setDate(y.getDate() - 1);
  for (const e of list) {
    const [h, m] = (e.remTime || '09:00').split(':').map(Number);
    const occs = new Set([ymd(occAfter(e, t)), ymd(occAfter(e, y))]);
    for (const os of occs) {
      const o = parseD(os);
      for (const d of e.reminders || []) {
        const at = new Date(o.getFullYear(), o.getMonth(), o.getDate() - d, h, m).getTime(), key = `${e.id}|${os}|${d}`;
        if (at <= now && at > now - 2*864e5 && !shown[key]) {
          shown[key] = now;
          const left = Math.round((o - t) / 864e5);
          const body = (left > 1 ? `Dans ${left} jours` : left === 1 ? 'Demain' : left === 0 ? "C'est aujourd'hui" : 'Hier') + ' · ' + fmt.format(o);
          await self.registration.showNotification(e.title, {body, tag:key, icon:'icons/icon-192.png', badge:'icons/badge-96.png', data:{id:e.id}});
        }
      }
    }
  }
  await set('shown', shown);
}
self.addEventListener('periodicsync', e => { if (e.tag === 'rappels') e.waitUntil(check()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data?.id;
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(cs => {
    const c = cs.find(x => x.url.includes('/compteur/'));
    if (c) { c.postMessage({open:id}); return c.focus(); }
    return self.clients.openWindow('./?e=' + encodeURIComponent(id || ''));
  }));
});
