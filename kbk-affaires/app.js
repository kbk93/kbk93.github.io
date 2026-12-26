'use strict';
/* KBK · Affaires — appli privée, hors ligne. Tout reste dans le téléphone (IndexedDB, chiffré AES-GCM). */

/* ================= outils ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const todayS = () => iso(new Date());
const dayDiff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const num = v => (v === '' || v == null || isNaN(+v)) ? 0 : +v;
const r3 = n => Math.round(n * 1000) / 1000;
const clone = o => JSON.parse(JSON.stringify(o));
const dfmt = new Intl.DateTimeFormat('fr-FR', {day: 'numeric', month: 'short', year: 'numeric'});
const dfull = new Intl.DateTimeFormat('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
const dtfmt = new Intl.DateTimeFormat('fr-FR', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'});
const fd = s => s ? dfmt.format(pd(s)) : '—';
const PALETTE = ['#2f8f62', '#2f6fb3', '#c07a12', '#b3372b', '#7a4fb3', '#1f8a8a', '#8a6d3b', '#d0568a', '#5f6b66', '#111412'];

function ymd(a, b) { // différence calendaire a -> b (a <= b), Date objets
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return {y, m, d};
}
function fmtYMD(o) {
  const p = [];
  if (o.y) p.push(o.y + (o.y > 1 ? ' ans' : ' an'));
  if (o.m) p.push(o.m + ' mois');
  if (o.d) p.push(o.d + (o.d > 1 ? ' jours' : ' jour'));
  return p.length ? p.join(' ') : '0 jour';
}
function addDur(s, n, unit) {
  const d = pd(s); n = +n;
  if (unit === 'mois') { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  else d.setDate(d.getDate() + n * (unit === 'semaines' ? 7 : 1));
  return iso(d);
}

/* ================= stockage chiffré ================= */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => btoa(String.fromCharCode(...u));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let KEY = null;

const idb = new Promise((res, rej) => { const r = indexedDB.open('kbk-affaires', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const kvGet = async k => { const d = await idb; return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); };
const kvSet = async (k, v) => { const d = await idb; return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const kvDel = async k => { const d = await idb; return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = r; t.onerror = r; }); };

async function seal(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, KEY, enc.encode(JSON.stringify(obj)));
  return {iv, ct};
}
async function unseal(blob) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: blob.iv}, KEY, blob.ct))); }

let saveT = null, saveChain = Promise.resolve();
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 250); }
function flush() {
  clearTimeout(saveT);
  if (!KEY || !S) return saveChain;
  saveChain = saveChain.then(async () => { try { await kvSet('data', await seal(S)); } catch (e) { toast('Enregistrement impossible : ' + e.message); } });
  return saveChain;
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('pagehide', flush);

/* ================= état ================= */
let S = null;
const opt = (k, n) => (S.opts[k] || []).find(o => o.n === n);
const O = (n, c, extra) => Object.assign({n, c}, extra || {});
function defaults() {
  return {
    v: 1,
    opts: {
      cat: [O('Villa / logement', PALETTE[0]), O('Immeuble', PALETTE[1]), O('Local commercial', PALETTE[2]), O('Équipement', PALETTE[4]), O('Industriel', PALETTE[6]), O('Autre', PALETTE[8])],
      type: [O('Marché privé', PALETTE[0]), O('Marché public', PALETTE[1])],
      etude: [O('Construction neuve', PALETTE[0]), O('Surélévation', PALETTE[1]), O('Extension', PALETTE[2]), O('Parcellaire', PALETTE[5]), O('Réhabilitation', PALETTE[6]), O('Aménagement', PALETTE[4]), O('Architecture d\'intérieur', PALETTE[7])],
      statut: [O('En cours', PALETTE[1]), O('En attente', PALETTE[2]), O('Terminé', PALETTE[0], {done: true})],
      liv: ['Plan de situation', 'Plans d\'architecte', 'Façades', 'Coupes', 'Notice descriptive', 'Dossier de permis de bâtir', 'Métré', 'Devis estimatif', 'Visuels 3D', 'Plans d\'exécution', 'CCTP'].map(n => O(n, PALETTE[8]))
    },
    fields: [],
    settings: {tva: 19, devise: 'DT', theme: 'auto', tab: 'projets', view: 'liste', kgroup: 'statut', sort: 'livraison', flt: {}, lastBackup: null, cmode: 'cours'},
    projects: []
  };
}
function migrate(s) {
  const d = defaults();
  s.opts = Object.assign({}, d.opts, s.opts || {});
  s.fields = s.fields || [];
  s.settings = Object.assign({}, d.settings, s.settings || {});
  s.settings.flt = s.settings.flt || {};
  s.projects = (s.projects || []).map(p => Object.assign({vers: [], liv: [], jrn: [], cf: {}}, p));
  return s;
}

/* ================= calculs ================= */
const annule = p => /annul|avort/i.test(p.statut || '');
const isDone = p => annule(p) || !!(opt('statut', p.statut) || {}).done;
// la TVA est une simple case à cocher : elle n'entre dans AUCUN calcul (demande de Karim, 26 déc. 2026)
const total = p => r3(num(p.hon));
const paye = p => r3((p.vers || []).reduce((a, v) => a + num(v.m), 0));
const reste = p => r3(total(p) - paye(p));
const aMontant = p => p.hon !== '' && p.hon != null;
const du = p => aMontant(p) && !annule(p) ? Math.max(0, reste(p)) : 0; // ce qui reste vraiment à encaisser
const anneeDe = p => (p.dcontact || iso(new Date(p.created || Date.now()))).slice(0, 4);
// total / payé / reste : affiché sur toutes les cartes, toujours
function m3(p) {
  const ok = aMontant(p), x = reste(p);
  return `<div class="m3"><div><small>Total</small><b>${ok ? fm(total(p)) : '—'}</b></div><div><small>Payé</small><b class="${paye(p) > 0 ? 'ok' : ''}">${fm(paye(p))}</b></div><div><small>${ok && x < 0 ? 'Trop-perçu' : 'Reste'}</small><b class="${!ok ? '' : x > 0 ? 'du' : 'ok'}">${ok ? fm(Math.abs(x)) : '—'}</b></div></div>`;
}
const fm = n => (n === '' || n == null || isNaN(n)) ? '—' : r3(n).toLocaleString('fr-FR', {maximumFractionDigits: 3}) + '\u00a0' + S.settings.devise;
function counter(p) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const now = todayS();
  const out = {done: isDone(p)};
  if (!p.dcontact && !p.dlivr) return out;
  const ref = out.done && p.fin ? p.fin : now;
  if (p.dcontact) {
    out.future = p.dcontact > ref;
    out.passeDays = Math.max(0, dayDiff(p.dcontact, ref));
    out.passe = out.future ? null : ymd(pd(p.dcontact), pd(ref));
    out.startIn = out.future ? ymd(pd(ref), pd(p.dcontact)) : null;
  }
  if (p.dlivr) {
    if (annule(p)) { /* annulé : ni en retard, ni livré */ }
    else if (out.done) {
      const delta = p.fin ? dayDiff(p.dlivr, p.fin) : 0;
      out.delta = delta;
      out.deltaYmd = delta === 0 ? null : (delta > 0 ? ymd(pd(p.dlivr), pd(p.fin)) : ymd(pd(p.fin), pd(p.dlivr)));
    } else if (p.dlivr >= now) {
      out.resteDays = dayDiff(now, p.dlivr); out.reste = ymd(pd(now), pd(p.dlivr));
    } else {
      out.lateDays = dayDiff(p.dlivr, now); out.late = ymd(pd(p.dlivr), pd(now));
    }
  }
  if (p.dcontact && p.dlivr && p.dlivr > p.dcontact) {
    out.pct = Math.max(0, Math.min(100, Math.round(dayDiff(p.dcontact, ref) / dayDiff(p.dcontact, p.dlivr) * 100)));
  }
  return out;
}
function delivChip(p) {
  const c = counter(p);
  if (c.done) return '';
  if (c.lateDays != null) return `<span class="late">retard ${c.lateDays} j</span>`;
  if (c.resteDays != null) return `<span class="${c.resteDays <= 14 ? 'soon' : ''}">${c.resteDays === 0 ? 'aujourd\'hui' : 'dans ' + c.resteDays + ' j'}</span>`;
  return '';
}
function chip(k, n) {
  if (!n) return '';
  const o = opt(k, n);
  return `<span class="chip" style="--c:${o ? o.c : '#69706b'}"><i></i>${esc(n)}</span>`;
}

/* ================= interface : base ================= */
const ICON = {
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>'
};
const svg = k => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;
const TABS = [['projets', 'Projets', 'folder'], ['compteur', 'Compteur', 'clock'], ['financier', 'Financier', 'money'], ['bilan', 'Bilan', 'chart'], ['reglages', 'Réglages', 'gear']];

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); }

/* --- feuilles plein écran (avec bouton retour Android) --- */
let sheetOpen = false, sheetGuard = null;
function openSheet(html, small) {
  const sh = $('#sh'); sh.className = 'sheet on' + (small ? ' small' : ''); sh.innerHTML = html; $('#ov').classList.add('on');
  if (!sheetOpen) { sheetOpen = true; history.pushState({sheet: 1}, ''); }
}
function hideSheet() { sheetOpen = false; sheetGuard = null; D = null; $('#sh').className = 'sheet'; $('#sh').innerHTML = ''; $('#ov').classList.remove('on'); }
function closeSheet() { if (!sheetOpen) return; hideSheet(); if (history.state && history.state.sheet) history.back(); }
addEventListener('popstate', async () => {
  if (!sheetOpen) return;
  if (sheetGuard && sheetGuard()) {
    history.pushState({sheet: 1}, '');
    if (await yes('Abandonner les modifications non enregistrées ?')) closeSheet();
    return;
  }
  hideSheet();
});
$('#ov').addEventListener('click', async () => { if (sheetGuard && sheetGuard() && !(await yes('Abandonner les modifications non enregistrées ?'))) return; closeSheet(); });

/* --- petites boîtes de dialogue --- */
function dlg(title, body, buttons) {
  return new Promise(resolve => {
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;z-index:250;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:18px';
    w.innerHTML = `<div class="card" style="width:min(420px,100%);display:grid;gap:14px;max-height:90vh;overflow:auto"><h2 style="font-size:19px">${esc(title)}</h2><div class="dbody" style="display:grid;gap:12px">${body}</div><div class="row wrap" style="justify-content:flex-end">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
    document.body.appendChild(w);
    const done = v => { w.remove(); resolve(v); };
    w.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) done(buttons[+b.dataset.i].v(w)); else if (e.target === w) done(null); });
    const f = $('input,textarea,select', w); if (f && f.type !== 'checkbox') setTimeout(() => f.focus(), 50);
    w.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const b = buttons.findIndex(x => x.ok); if (b >= 0) done(buttons[b].v(w)); } });
  });
}
const yes = (msg, ok = 'Oui') => dlg('Confirmer', `<p style="margin:0">${esc(msg)}</p>`, [{t: 'Non', v: () => false}, {t: ok, cls: 'pri', ok: 1, v: () => true}]).then(v => !!v);
function ask(title, value = '', label = '', type = 'text') {
  return dlg(title, `<div class="f">${label ? `<label>${esc(label)}</label>` : ''}<input class="in" type="${type}" value="${esc(value)}"></div>`, [{t: 'Annuler', v: () => null}, {t: 'OK', cls: 'pri', ok: 1, v: w => $('input', w).value.trim()}]);
}
function multi(title, text) {
  return dlg(title, `<div class="f"><textarea class="in" style="min-height:140px">${esc(text)}</textarea></div>`, [{t: 'Annuler', v: () => null}, {t: 'OK', cls: 'pri', v: w => $('textarea', w).value.trim()}]);
}
const choose = (title, msg, btns) => dlg(title, `<p style="margin:0">${esc(msg)}</p>`, [...btns.map(b => ({t: b[0], cls: b[2] || '', v: () => b[1]})), {t: 'Annuler', v: () => null}]);

/* ================= verrou ================= */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (S && S.settings.tab === 'reglages') render(); });

async function boot() {
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', async e => { // nouvelle version prête : on recharge, sauf si une fiche est ouverte
      if (e.data !== 'maj') return;
      if (e.ports[0]) e.ports[0].postMessage('ok');
      if (!sheetOpen && !document.querySelector('.dbody')) { await flush(); location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
  // pas de mot de passe (demande de Karim, 26 déc. 2026) : la clé est créée et gardée sur l'appareil
  try {
    KEY = await kvGet('devkey') || null;
    if (KEY && await loadData()) return start();
    const blob = await kvGet('data');
    if (blob) { // données fermées par un ancien mot de passe : mises de côté, jamais effacées
      await kvSet('verrou-' + Date.now(), {data: blob, meta: await kvGet('meta'), key: KEY});
      await kvSet('verrou', true);
      await kvDel('data');
    }
    await kvDel('meta');
    KEY = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
    await kvSet('devkey', KEY);
    S = defaults(); await flush(); start();
  } catch (x) { $('#lockerr').textContent = 'Ouverture impossible : ' + x.message; }
}
// 26 déc. 2026, accord de Karim : ces affaires avortées et jamais payées passent en « Annulé » (une seule fois)
const AVORTEES = ['12631', '112614', '112626', '112617', '62507'];
function corrige() {
  if (!S.projects.length || S.settings.avortees) return;
  if (!S.opts.statut.some(o => o.n === 'Annulé')) S.opts.statut.push(O('Annulé', PALETTE[5]));
  S.projects.forEach(p => { if (AVORTEES.includes(String(p.aff).trim()) && p.statut === 'Terminé' && !paye(p)) p.statut = 'Annulé'; });
  S.settings.avortees = true; save();
}
async function loadData() {
  const blob = await kvGet('data');
  if (!blob) { S = defaults(); return true; }
  try { S = migrate(await unseal(blob)); const prev = await kvGet('data'); await kvSet('data_prev', prev); return true; } catch (e) { return false; }
}
function start() {
  $('#lock').classList.add('hide'); $('#app').classList.remove('hide');
  corrige();
  applyTheme();
  kvGet('verrou').then(v => { if (v) toast('Anciennes données retrouvées et gardées de côté'); });
  $('#nav').innerHTML = TABS.map(t => `<button data-a="tab" data-t="${t[0]}">${svg(t[2])}${t[1]}</button>`).join('');
  render();
}
const ZOOMS = [['1', 'Normal'], ['1.15', 'Grand'], ['1.3', 'Très grand'], ['1.5', 'Énorme']];
const zoomNow = () => +(document.documentElement.style.zoom || 1);
function stepZoom(d) { const z = Math.round(Math.min(2, Math.max(.8, zoomNow() + d)) * 100) / 100; applyZoom(z); render(); toast('Taille du texte : ' + Math.round(z * 100) + ' %'); }
function applyZoom(z) { document.documentElement.style.zoom = z; document.documentElement.style.setProperty('--z', z); try { localStorage.setItem('kbk-aff-zoom', z); } catch (e) {} }
function applyTheme() { const t = S.settings.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }

/* ================= rendu principal ================= */
function render() {
  const tab = S.settings.tab;
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  $('#fab').classList.toggle('hide', !(tab === 'projets' || tab === 'compteur'));
  $('#ttl').textContent = {projets: 'Projets', compteur: 'Compteur', financier: 'Financier', bilan: 'Bilan', reglages: 'Réglages'}[tab];
  $('#hacts').innerHTML = '';
  ({projets: rProjets, compteur: rCompteur, financier: rFinancier, bilan: rBilan, reglages: rReglages})[tab]();
}

/* ---------- filtres, tri ---------- */
const SORTS = {
  livraison: ['Livraison (proche d\'abord)', (a, b) => (a.dlivr || '9999').localeCompare(b.dlivr || '9999')],
  contact: ['Contact (récent d\'abord)', (a, b) => (b.dcontact || '').localeCompare(a.dcontact || '')],
  numero: ['Numéro d\'affaire', (a, b) => String(a.aff).localeCompare(String(b.aff), 'fr', {numeric: true})],
  nom: ['Nom', (a, b) => String(a.nom).localeCompare(String(b.nom), 'fr')],
  honoraires: ['Honoraires (haut d\'abord)', (a, b) => total(b) - total(a)],
  reste: ['Reste à payer (haut d\'abord)', (a, b) => reste(b) - reste(a)],
  note: ['Note (haute d\'abord)', (a, b) => num(b.score) - num(a.score)]
};
function visible() {
  const f = S.settings.flt, q = (f.q || '').toLowerCase().trim();
  let l = S.projects.filter(p => {
    if (q && !`${p.aff} ${p.nom} ${p.moa} ${p.loc} ${p.notes} ${p.tel}`.toLowerCase().includes(q)) return false;
    for (const k of ['cat', 'statut', 'type', 'etude']) if (f[k] && p[k] !== f[k]) return false;
    if (f.decl === 'oui' && !p.decl) return false;
    if (f.decl === 'non' && p.decl) return false;
    if (f.paye === 'impaye' && !(reste(p) > 0)) return false;
    if (f.paye === 'solde' && reste(p) > 0) return false;
    if (f.fini === 'cours' && isDone(p)) return false;
    if (f.fini === 'fini' && !isDone(p)) return false;
    return true;
  });
  return l.sort(SORTS[S.settings.sort] ? SORTS[S.settings.sort][1] : SORTS.livraison[1]);
}
const fcount = () => ['cat', 'statut', 'type', 'etude', 'decl', 'paye', 'fini'].filter(k => S.settings.flt[k]).length;

/* ================= onglet Projets ================= */
function rProjets() {
  const s = S.settings;
  $('#hacts').innerHTML = `<button class="ib" data-a="filters" aria-label="Filtres" style="position:relative">${svg('filter')}${fcount() ? `<span class="badge" style="position:absolute;top:-6px;right:-6px">${fcount()}</span>` : ''}</button>`;
  // la date la plus récente entre l'export à la main et la sauvegarde automatique faite par AB
  let auto = 0; try { auto = (JSON.parse(localStorage.getItem('kbk-aff-auto')) || {}).t || 0; } catch (e) {}
  const lb = [s.lastBackup, auto ? new Date(auto).toISOString() : null].filter(Boolean).sort().pop();
  const old = lb ? dayDiff(lb.slice(0, 10), todayS()) : 999;
  const firstAge = S.projects.length ? dayDiff(iso(new Date(Math.min(...S.projects.map(p => p.created || Date.now())))), todayS()) : 0;
  const bk = S.projects.length && old > 14 && (lb || firstAge >= 3) ? `<div class="banner"><span>${lb ? 'Dernière sauvegarde il y a ' + old + ' jours.' : 'Aucune sauvegarde faite.'} Les données ne vivent que dans ce téléphone.</span><button class="btn sm pri" data-a="export">Sauvegarder</button></div>` : '';
  $('#main').innerHTML = `${bk}
  <div class="row"><input class="search" id="q" type="search" placeholder="Rechercher un projet, un client, une ville…" value="${esc(s.flt.q || '')}"></div>
  <div class="row" style="margin-top:10px"><div class="seg grow">${[['liste', 'Liste'], ['kanban', 'Kanban'], ['tableau', 'Tableau']].map(v => `<button data-a="view" data-v="${v[0]}" class="${s.view === v[0] ? 'on' : ''}">${v[1]}</button>`).join('')}</div></div>
  <div id="pbox"></div>`;
  $('#q').addEventListener('input', e => { s.flt.q = e.target.value; save(); rPBox(); });
  rPBox();
}
function rPBox() {
  const s = S.settings, l = visible(), box = $('#pbox');
  const sortSel = `<select class="in" data-a="sort" style="min-height:42px;padding:8px 10px;width:auto;max-width:100%">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${s.sort === k ? 'selected' : ''}>${esc(v[0])}</option>`).join('')}</select>`;
  const head = `<div class="row wrap" style="margin-top:12px;justify-content:space-between"><span class="mute">${l.length} projet${l.length > 1 ? 's' : ''}${l.length !== S.projects.length ? ' sur ' + S.projects.length : ''}</span>${s.view === 'kanban' ? kgroupSel() : sortSel}</div>`;
  if (!S.projects.length) { box.innerHTML = `<div class="empty"><p style="font-size:19px;color:var(--ink);font-weight:700;margin:0 0 6px">Aucun projet pour l'instant</p>Touche le bouton + pour ajouter une affaire, ou reprends ton fichier de sauvegarde.<br><button class="btn pri" data-a="import" style="margin-top:18px;width:100%">Charger mon fichier</button></div>`; return; }
  if (!l.length) { box.innerHTML = head + `<div class="empty">Aucun projet ne correspond aux filtres.</div>`; return; }
  box.innerHTML = head + (s.view === 'kanban' ? kanban(l) : s.view === 'tableau' ? tableau(l) : liste(l));
}
const kgroupSel = () => `<select class="in" data-a="kgroup" style="min-height:42px;padding:8px 10px;width:auto">${[['statut', 'Colonnes : statut'], ['cat', 'Colonnes : catégorie'], ['type', 'Colonnes : type de marché'], ['etude', 'Colonnes : type d\'études']].map(v => `<option value="${v[0]}" ${S.settings.kgroup === v[0] ? 'selected' : ''}>${v[1]}</option>`).join('')}</select>`;

function pCard(p, kan) {
  const c = counter(p);
  const liv = p.liv.length ? `${p.liv.filter(x => x.ok).length}/${p.liv.length} livrables` : '';
  if (kan) return `<div class="kc" data-id="${p.id}" data-a="open">
    <span class="grip" data-grip="1" aria-label="Déplacer"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg></span>
    <span class="no">${esc(p.aff) || '—'}</span><span class="nm">${esc(p.nom) || 'Sans nom'}</span>
    <span class="sub">${[p.moa, p.loc].filter(Boolean).map(esc).join(' · ')}</span>
    <div class="row wrap">${S.settings.kgroup !== 'cat' ? chip('cat', p.cat) : ''}${S.settings.kgroup !== 'etude' ? chip('etude', p.etude) : ''}</div>
    ${m3(p)}${delivChip(p) ? `<div class="sub" style="text-align:right">${delivChip(p)}</div>` : ''}</div>`;
  return `<button class="pc" data-a="open" data-id="${p.id}">
    <div class="t"><span class="no">${esc(p.aff) || '—'}</span><span class="nm grow">${esc(p.nom) || 'Sans nom'}</span>${delivChip(p)}</div>
    <div class="sub">${[p.moa, p.loc].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div>
    <div class="row wrap">${chip('statut', p.statut)}${chip('cat', p.cat)}${chip('type', p.type)}${chip('etude', p.etude)}</div>
    ${m3(p)}
    ${c.pct != null ? `<div class="bar"><b style="width:${c.pct}%"></b></div>` : ''}
    ${liv ? `<div class="sub">${liv}</div>` : ''}</button>`;
}
const liste = l => `<div class="plist">${l.map(p => pCard(p)).join('')}</div>`;

function kanban(l) {
  const k = S.settings.kgroup;
  const names = (S.opts[k] || []).map(o => o.n);
  const extra = [...new Set(l.map(p => p[k]).filter(v => v && !names.includes(v)))];
  const cols = [...names, ...extra];
  const none = l.filter(p => !p[k]);
  const colHtml = (v, label, items, color) => `<div class="col" data-v="${esc(v)}"><h3>${color ? `<i style="width:10px;height:10px;border-radius:50%;background:${color}"></i>` : ''}${esc(label)}<small>${items.length}${items.some(p => aMontant(p) && !annule(p)) ? ' · ' + fm(items.reduce((a, p) => a + (annule(p) ? 0 : total(p)), 0)) : ''}</small></h3>${items.sort((a, b) => num(a.ord) - num(b.ord)).map(p => pCard(p, true)).join('')}</div>`;
  return `<div class="board" id="board">${none.length ? colHtml('', 'Non classé', none) : ''}${cols.map(v => colHtml(v, v, l.filter(p => p[k] === v), (opt(k, v) || {}).c)).join('')}<button class="addcol" data-a="addcol">＋ Colonne</button></div>`;
}

function colsDef() {
  const c = [
    ['N°', p => esc(p.aff), p => p.aff], ['Projet', p => esc(p.nom), p => p.nom], ['Maître d\'ouvrage', p => esc(p.moa), p => p.moa],
    ['Catégorie', p => chip('cat', p.cat), p => p.cat], ['Statut', p => chip('statut', p.statut), p => p.statut], ['Type', p => esc(p.type), p => p.type],
    ['Études', p => esc(p.etude), p => p.etude], ['Lieu', p => esc(p.loc), p => p.loc],
    ['Contact', p => fd(p.dcontact), p => p.dcontact || ''], ['Livraison', p => fd(p.dlivr), p => p.dlivr || '9999'],
    ['Honoraires', p => p.hon === '' ? '—' : fm(num(p.hon)), p => num(p.hon), 'num'], ['TVA', p => p.tva ? 'Oui' : 'Non', p => +!!p.tva],
    ['Déclaré', p => p.decl ? 'Oui' : 'Non', p => +!!p.decl], 
    ['Avance dem.', p => p.avance === '' ? '—' : fm(num(p.avance)), p => num(p.avance), 'num'], ['Payé', p => fm(paye(p)), p => paye(p), 'num'], ['Reste', p => p.hon === '' ? '—' : fm(reste(p)), p => reste(p), 'num'],
    ['Visite', p => p.visite ? 'Oui' : 'Non', p => +!!p.visite], ['Note', p => p.score === '' || p.score == null ? '—' : p.score + '/100', p => num(p.score), 'num']
  ];
  S.fields.forEach(f => c.push([f.label, p => { const v = (p.cf || {})[f.id]; return f.kind === 'oui' ? (v ? 'Oui' : 'Non') : f.kind === 'date' ? fd(v) : esc(v ?? ''); }, p => (p.cf || {})[f.id] ?? '']));
  return c;
}
let tsort = {i: 9, d: 1};
function tableau(l) {
  const cols = colsDef();
  const rows = [...l].sort((a, b) => { const x = cols[tsort.i][2](a), y = cols[tsort.i][2](b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr', {numeric: true})) * tsort.d; });
  const sum = i => fm(rows.reduce((a, p) => a + (annule(p) ? 0 : cols[i][2](p)), 0)); // annulés jamais comptés
  const tot = {10: 1, 13: 1, 14: 1, 15: 1};
  return `<div class="tw"><table><thead><tr>${cols.map((c, i) => `<th class="${c[3] || ''}" data-a="tsort" data-i="${i}">${esc(c[0])}${tsort.i === i ? (tsort.d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(p => `<tr class="r" data-a="open" data-id="${p.id}">${cols.map(c => `<td class="${c[3] || ''}">${c[1](p)}</td>`).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr>${cols.map((c, i) => `<td class="${c[3] || ''}">${i === 0 ? rows.length : tot[i] ? sum(i) : ''}</td>`).join('')}</tr></tfoot></table></div>`;
}

/* --- glisser-déposer du Kanban (poignée à 6 points : le défilement reste libre) --- */
let dragEnd = 0;
document.addEventListener('pointerdown', e => {
  const grip = e.target.closest('[data-grip]');
  if (!grip) return;
  e.preventDefault(); e.stopPropagation();
  const card = grip.closest('.kc'), id = card.dataset.id, board = $('#board');
  const g = card.cloneNode(true); g.className = 'kc ghost'; document.body.appendChild(g);
  card.classList.add('drag'); document.body.classList.add('dragging'); board.style.scrollSnapType = 'none';
  let x = e.clientX, y = e.clientY, over = null, raf;
  const place = () => { const z = zoomNow(); g.style.left = (x / z - 130) + 'px'; g.style.top = (y / z - 24) + 'px'; };
  const pick = () => { const el = document.elementFromPoint(x, y); const c = el && el.closest('.col'); if (c !== over) { over && over.classList.remove('over'); over = c; over && over.classList.add('over'); } };
  const loop = () => {
    if (x < 50) board.scrollLeft -= 14; else if (x > innerWidth - 50) board.scrollLeft += 14;
    if (y < 130) scrollBy(0, -12); else if (y > innerHeight - 110) scrollBy(0, 12);
    pick(); raf = requestAnimationFrame(loop);
  };
  place(); loop();
  const mv = ev => { x = ev.clientX; y = ev.clientY; place(); };
  const up = ev => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    dragEnd = Date.now(); cancelAnimationFrame(raf); g.remove(); card.classList.remove('drag'); document.body.classList.remove('dragging'); board.style.scrollSnapType = ''; over && over.classList.remove('over');
    if (ev.type === 'pointercancel') return;
    x = ev.clientX; y = ev.clientY; pick();
    const col = over || (document.elementFromPoint(x, y) || {closest: () => null}).closest('.col');
    if (!col) return;
    const k = S.settings.kgroup, p = S.projects.find(q => q.id === id), val = col.dataset.v;
    const mates = $$('.kc', col).filter(c => c.dataset.id !== id);
    const before = mates.find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
    const ords = mates.map(c => num(S.projects.find(q => q.id === c.dataset.id).ord));
    const idx = before ? mates.indexOf(before) : mates.length;
    p.ord = ords.length === 0 ? Date.now() : idx === 0 ? ords[0] - 1 : idx >= ords.length ? ords[ords.length - 1] + 1 : (ords[idx - 1] + ords[idx]) / 2;
    if (p[k] !== val) { if (k === 'statut') setStatut(p, val); else p[k] = val; }
    save(); rPBox();
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}, {passive: false});

function setStatut(p, name) {
  p.statut = name;
  if ((opt('statut', name) || {}).done) { if (!p.fin) p.fin = todayS(); } else p.fin = '';
}

/* ================= fiche projet (éditeur) ================= */
let D = null, D0 = '';
function newProject() {
  const y = new Date().getFullYear();
  const n = S.projects.filter(p => String(p.aff).startsWith(y + '-')).length + 1;
  return {id: uid(), aff: `${y}-${pad(n).padStart(3, '0')}`, nom: '', moa: '', tel: '', cat: '', type: S.opts.type[0] ? S.opts.type[0].n : '', etude: '', statut: S.opts.statut[0] ? S.opts.statut[0].n : '', loc: '', visite: false, dvisite: '', dcontact: todayS(), dlivr: '', duree: '', unite: 'mois', hon: '', decl: false, tva: false, avance: '', vers: [], score: '', liv: [], notes: '', jrn: [], cf: {}, ord: Date.now(), created: Date.now(), fin: ''};
}
function selHtml(k, v, label, key) {
  const names = (S.opts[key || k] || []).map(o => o.n);
  const list = v && !names.includes(v) ? [...names, v] : names;
  return `<div class="f"><label>${esc(label)}</label><select data-k="${k}" data-opt="${key || k}"><option value="">—</option>${list.map(n => `<option ${n === v ? 'selected' : ''} value="${esc(n)}">${esc(n)}</option>`).join('')}<option value="__new__">＋ Nouvelle option…</option></select></div>`;
}
const tg = (k, label, on) => `<button type="button" class="tog ${on ? 'on' : ''}" data-tg="${k}"><span>${esc(label)}</span><span class="sw"></span></button>`;
function openEditor(id) {
  const p = id ? S.projects.find(q => q.id === id) : null;
  D = p ? clone(p) : newProject(); D.isNew = !p; D0 = JSON.stringify(D);
  const locs = [...new Set(S.projects.map(q => q.loc).filter(Boolean))];
  const cf = S.fields.length ? `<div class="fs"><h3>Autres champs</h3>${S.fields.map(f => cfHtml(f)).join('')}</div>` : '';
  openSheet(`<div class="hd"><h2>${p ? 'Fiche projet' : 'Nouveau projet'}</h2><button class="ib" data-a="closesheet" aria-label="Fermer">${svg('close')}</button></div>
  <div class="bd" id="ebd">
   <div class="fs"><h3>Projet</h3>
     <div class="g2"><div class="f"><label>N° d'affaire</label><input type="text" data-k="aff" value="${esc(D.aff)}"></div>${selHtml('statut', D.statut, 'Statut')}</div>
     <div class="f"><label>Intitulé du projet</label><input type="text" data-k="nom" value="${esc(D.nom)}" placeholder="Ex. Villa Ben Salah"></div>
     <div class="g2"><div class="f"><label>Maître d'ouvrage</label><input type="text" data-k="moa" value="${esc(D.moa)}"></div><div class="f"><label>Téléphone</label><input type="tel" data-k="tel" value="${esc(D.tel)}"></div></div>
     <div class="f"><label>Localisation</label><input type="text" data-k="loc" list="locs" value="${esc(D.loc)}"><datalist id="locs">${locs.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
     <div id="callrow"></div></div>
   <div class="fs"><h3>Classement</h3>${selHtml('cat', D.cat, 'Catégorie')}${selHtml('type', D.type, 'Type de marché')}${selHtml('etude', D.etude, 'Type d\'études')}</div>
   <div class="fs"><h3>Délais</h3>
     <div class="g2"><div class="f"><label>Date de contact du MOA</label><input type="date" data-k="dcontact" value="${esc(D.dcontact)}"></div><div class="f"><label>Date de livraison</label><input type="date" data-k="dlivr" value="${esc(D.dlivr)}"></div></div>
     <div class="g2"><div class="f"><label>Durée d'études</label><input type="number" inputmode="decimal" data-k="duree" value="${esc(D.duree)}" min="0"></div><div class="f"><label>Unité</label><select data-k="unite">${['jours', 'semaines', 'mois'].map(u => `<option ${D.unite === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div>
     <div id="finrow"></div>
     ${tg('visite', 'Visite sur site', D.visite)}<div class="f" id="visrow"><label>Date de visite</label><input type="date" data-k="dvisite" value="${esc(D.dvisite)}"></div>
     <div id="cnt"></div></div>
   <div class="fs"><h3>Honoraires</h3>
     <div class="f"><label>Honoraires totaux (${esc(S.settings.devise)})</label><input type="number" inputmode="decimal" data-k="hon" value="${esc(D.hon)}" min="0" step="any"></div>
     ${tg('decl', 'Honoraires déclarés', D.decl)}${tg('tva', 'TVA', D.tva)}
     <div class="f"><label>Avance demandée (${esc(S.settings.devise)})</label><input type="number" inputmode="decimal" data-k="avance" value="${esc(D.avance)}" min="0" step="any"></div>
     <div><div class="lbl">Versements reçus</div><div id="vers"></div><button type="button" class="btn sm" data-a="addvers" style="margin-top:8px">＋ Ajouter un versement</button></div>
     <div class="sum" id="sum"></div></div>
   <div class="fs"><h3>Livrables demandés</h3><div id="livs"></div>
     <div class="row"><input class="in grow" id="newliv" list="livsug" placeholder="Ajouter un livrable…" style="min-height:46px"><datalist id="livsug">${S.opts.liv.map(o => `<option value="${esc(o.n)}">`).join('')}</datalist><button type="button" class="btn pri" data-a="addliv">Ajouter</button></div></div>
   <div class="fs"><h3>Note du projet</h3><div class="row"><span class="bigscore" id="scv"></span><input type="range" min="0" max="100" step="1" data-k="score" id="scr" value="${D.score === '' ? 0 : D.score}"></div><button class="btn sm" type="button" data-a="noscore">Pas de note</button></div>
   <div class="fs"><h3>Notes</h3><div class="f"><textarea data-k="notes" placeholder="Remarques, contraintes, rappels…">${esc(D.notes)}</textarea></div></div>
   <div class="fs"><h3>Journal</h3><div class="f"><textarea id="newjr" placeholder="Écris une entrée : appel client, décision, visite…" style="min-height:80px"></textarea></div><button type="button" class="btn pri sm" data-a="addjr" style="justify-self:start">Ajouter au journal</button><div id="jrn"></div></div>
   ${cf}
  </div>
  <div class="ft">${p ? '<button class="btn bad" data-a="delproj" style="flex:0 0 auto">Supprimer</button>' : ''}<button class="btn pri" data-a="saveproj">Enregistrer</button></div>`);
  sheetGuard = () => JSON.stringify(D) !== D0;
  eRefresh(); eVers(); eLivs(); eJrn();
}
function cfHtml(f) {
  const v = D.cf[f.id];
  if (f.kind === 'oui') return tg('cf:' + f.id, f.label, !!v);
  if (f.kind === 'choix') return selHtml('cf:' + f.id, v || '', f.label, 'cf_' + f.id);
  const t = f.kind === 'nombre' ? 'number' : f.kind === 'date' ? 'date' : 'text';
  return `<div class="f"><label>${esc(f.label)}</label><input type="${t}" ${t === 'number' ? 'inputmode="decimal" step="any"' : ''} data-k="cf:${f.id}" value="${esc(v ?? '')}"></div>`;
}
function eRefresh() {
  const sh = $('#sh'); if (!D) return;
  $('#visrow', sh).classList.toggle('hide', !D.visite);
  const so = opt('statut', D.statut);
  $('#finrow', sh).innerHTML = so && so.done ? `<div class="f"><label>Terminé le</label><input type="date" data-k="fin" value="${esc(D.fin || todayS())}"></div>` : '';
  const tel = String(D.tel || '').replace(/[^\d+]/g, '');
  $('#callrow', sh).innerHTML = tel ? `<a class="btn sm" style="text-decoration:none;display:inline-block;justify-self:start" href="tel:${tel}">Appeler le MOA</a>` : '';
  const sc = $('#scv', sh); sc.textContent = D.score === '' ? '—' : D.score + '/100';
  const t = total(D), pa = paye(D), r = reste(D);
  $('#sum', sh).innerHTML = `<div><span>Honoraires totaux</span><b>${fm(t)}</b></div><div><span>Déjà payé</span><b>${fm(pa)}</b></div><div><span>Reste à payer</span><b style="color:${r > 0 ? 'var(--warn)' : 'var(--ok)'}">${fm(r)}</b></div>${num(D.avance) > 0 ? `<div><span>Avance demandée</span><b>${pa >= num(D.avance) ? 'reçue ✓' : 'manque ' + fm(r3(num(D.avance) - pa))}</b></div>` : ''}`;
  const c = counter(D);
  $('#cnt', sh).innerHTML = (c.passe || c.reste || c.late || c.done) ? `<div class="sum"><div><span>Temps passé</span><b>${c.passe ? fmtYMD(c.passe) : c.future ? 'pas commencé' : '—'}</b></div>${c.done ? `<div><span>Livraison</span><b>${c.delta == null ? '' : c.delta === 0 ? 'dans les temps' : c.delta > 0 ? 'en retard de ' + fmtYMD(c.deltaYmd) : 'en avance de ' + fmtYMD(c.deltaYmd)}</b></div>` : c.reste ? `<div><span>Temps restant</span><b>${fmtYMD(c.reste)}</b></div>` : c.late ? `<div><span>En retard de</span><b class="late">${fmtYMD(c.late)}</b></div>` : ''}</div>` : '';
}
function eVers() {
  $('#vers').innerHTML = D.vers.length ? D.vers.map((v, i) => `<div class="li" data-i="${i}"><input type="date" data-vk="d" value="${esc(v.d)}" style="max-width:150px"><input type="number" inputmode="decimal" step="any" data-vk="m" value="${esc(v.m)}" placeholder="Montant"><button type="button" class="x" data-a="delvers" data-i="${i}">${svg('close')}</button></div>`).join('') : '<span class="mute">Aucun versement.</span>';
}
function eLivs() {
  $('#livs').innerHTML = D.liv.length ? D.liv.map((v, i) => `<div class="li ${v.ok ? 'ok' : ''}" data-i="${i}"><input type="checkbox" data-lk="ok" ${v.ok ? 'checked' : ''}><input type="text" class="tx" data-lk="t" value="${esc(v.t)}"><button type="button" class="x" data-a="delliv" data-i="${i}">${svg('close')}</button></div>`).join('') : '<span class="mute">Aucun livrable listé.</span>';
}
function eJrn() {
  $('#jrn').innerHTML = D.jrn.length ? [...D.jrn].sort((a, b) => b.ts - a.ts).map(j => `<div class="jr"><small>${dtfmt.format(new Date(j.ts))} · <a href="#" data-a="editjr" data-id="${j.id}" style="color:var(--acc)">modifier</a> · <a href="#" data-a="deljr" data-id="${j.id}" style="color:var(--bad)">supprimer</a></small><p>${esc(j.t)}</p></div>`).join('') : '<span class="mute">Pas encore d\'entrée.</span>';
}
function setK(k, v) { if (k.startsWith('cf:')) D.cf[k.slice(3)] = v; else D[k] = v; }
// saisie dans l'éditeur
document.addEventListener('input', e => {
  if (!D || !sheetOpen) return;
  const t = e.target, row = t.closest('.li');
  if (t.dataset.vk) { D.vers[+row.dataset.i][t.dataset.vk] = t.dataset.vk === 'm' && t.value !== '' ? +t.value : t.value; eRefresh(); return; }
  if (t.dataset.lk) { const it = D.liv[+row.dataset.i]; if (t.dataset.lk === 'ok') { it.ok = t.checked; row.classList.toggle('ok', t.checked); } else it.t = t.value; return; }
  const k = t.dataset.k; if (!k || t.tagName === 'SELECT') return;
  let v = t.value;
  if (t.type === 'number' || t.type === 'range') v = v === '' ? '' : +v;
  setK(k, v);
  if (k === 'dcontact' || k === 'duree') autoLivr();
  eRefresh();
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.a === 'sort') { S.settings.sort = t.value; save(); return rPBox(); }
  if (t.dataset.a === 'kgroup') { S.settings.kgroup = t.value; save(); return rPBox(); }
  if (!D || !sheetOpen || !t.dataset.k || t.tagName !== 'SELECT') return;
  const k = t.dataset.k;
  if (t.value === '__new__') {
    const key = t.dataset.opt, n = await ask('Nouvelle option', '', 'Nom');
    if (!n) { t.value = (k.startsWith('cf:') ? D.cf[k.slice(3)] : D[k]) || ''; return; }
    if (!(S.opts[key] || (S.opts[key] = [])).some(o => o.n.toLowerCase() === n.toLowerCase())) S.opts[key].push(O(n, PALETTE[S.opts[key].length % PALETTE.length]));
    const exact = S.opts[key].find(o => o.n.toLowerCase() === n.toLowerCase()).n;
    save(); setK(k, exact);
    const label = $('label', t.closest('.f')).textContent;
    t.closest('.f').outerHTML = selHtml(k, exact, label, key);
  } else setK(k, t.value);
  eRefresh();
});
function autoLivr() {
  if (D.dlivr && D.dlivrAuto !== D.dlivr) return;
  if (D.dcontact && num(D.duree) > 0) { D.dlivr = addDur(D.dcontact, D.duree, D.unite); D.dlivrAuto = D.dlivr; const i = $('[data-k="dlivr"]'); if (i) i.value = D.dlivr; }
}
async function saveProject() {
  if (!D.aff && !D.nom) { toast('Donne au moins un numéro ou un nom.'); return; }
  const dup = S.projects.find(q => q.id !== D.id && D.aff && q.aff === D.aff);
  if (dup && !(await yes(`Le numéro ${D.aff} existe déjà (${dup.nom || 'sans nom'}). Enregistrer quand même ?`))) return;
  const p = clone(D); delete p.isNew; delete p.dlivrAuto;
  const so = opt('statut', p.statut);
  if (so && so.done) { if (!p.fin) p.fin = todayS(); } else p.fin = '';
  const i = S.projects.findIndex(q => q.id === p.id);
  if (i >= 0) S.projects[i] = p; else S.projects.push(p);
  save(); D = null; closeSheet(); render(); toast('Projet enregistré');
}

/* ================= filtres ================= */
function openFilters() {
  const f = S.settings.flt;
  const sel = (k, label, list) => `<div class="f"><label>${label}</label><select data-fk="${k}"><option value="">Tous</option>${list.map(n => `<option ${f[k] === n ? 'selected' : ''} value="${esc(n)}">${esc(n)}</option>`).join('')}</select></div>`;
  const yn = (k, label, a) => `<div class="f"><label>${label}</label><select data-fk="${k}"><option value="">Tous</option>${a.map(x => `<option ${f[k] === x[0] ? 'selected' : ''} value="${x[0]}">${x[1]}</option>`).join('')}</select></div>`;
  openSheet(`<div class="hd"><h2>Filtres</h2><button class="ib" data-a="closesheet">${svg('close')}</button></div><div class="bd"><div class="fs">
  ${sel('statut', 'Statut', S.opts.statut.map(o => o.n))}${sel('cat', 'Catégorie', S.opts.cat.map(o => o.n))}${sel('type', 'Type de marché', S.opts.type.map(o => o.n))}${sel('etude', 'Type d\'études', S.opts.etude.map(o => o.n))}
  ${yn('fini', 'Avancement', [['cours', 'En cours (non terminés)'], ['fini', 'Terminés']])}${yn('paye', 'Paiement', [['impaye', 'Reste à payer'], ['solde', 'Soldés']])}${yn('decl', 'Honoraires déclarés', [['oui', 'Déclarés'], ['non', 'Non déclarés']])}
  </div></div><div class="ft"><button class="btn" data-a="clearf">Tout effacer</button><button class="btn pri" data-a="closesheet">Voir les résultats</button></div>`, true);
}
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.fk; if (k) { S.settings.flt[k] = e.target.value; save(); render(); } });

/* ================= onglet Compteur ================= */
let CM = (() => { const d = new Date(); return {y: d.getFullYear(), m: d.getMonth(), sel: todayS()}; })();
const CCOL = {late: '#e5484d', done: '#1f9d6b', wait: '#e08a00', run: '#3d5afe', none: '#5f6b66'};
const ymdHtml = o => { const p = []; if (o.y) p.push([o.y, o.y > 1 ? 'ans' : 'an']); if (o.m) p.push([o.m, 'mois']); if (o.d || !p.length) p.push([o.d, o.d > 1 ? 'jours' : 'jour']); return p.length > 1 ? p.slice(0, -1).map(x => `<b>${x[0]}</b> ${x[1]}`).join(', ') + ' et ' + `<b>${p[p.length - 1][0]}</b> ${p[p.length - 1][1]}` : `<b>${p[0][0]}</b> ${p[0][1]}`; };
const tot = n => n >= 30 ? ` · ${n.toLocaleString('fr-FR')} jours au total` : '';
function cState(p, c) { if (c.done) return 'done'; if (c.lateDays != null) return 'late'; if (p.statut === 'En attente' || c.future) return 'wait'; return (p.dcontact || p.dlivr) ? 'run' : 'none'; }
function rCompteur() {
  const mode = S.settings.cmode, sort = S.settings.csort || 'near';
  const all = S.projects.filter(p => p.dcontact || p.dlivr);
  const n = m => all.filter(p => m === 'tous' || (m === 'cours' ? !isDone(p) : isDone(p))).length;
  let list = all.filter(p => mode === 'tous' || (mode === 'cours' ? !isDone(p) : isDone(p))).map(p => [p, counter(p)]);
  const key = ([p, c]) => c.lateDays != null ? -1e6 - c.lateDays : c.resteDays != null ? c.resteDays : c.done ? 1e8 - (c.passeDays || 0) : 1e7;
  if (sort === 'near') list.sort((a, b) => key(a) - key(b));
  else if (sort === 'livr') list.sort((a, b) => (a[0].dlivr || '9999').localeCompare(b[0].dlivr || '9999'));
  else if (sort === 'contact') list.sort((a, b) => (b[0].dcontact || '').localeCompare(a[0].dcontact || ''));
  else list.sort((a, b) => (a[0].nom || '').localeCompare(b[0].nom || '', 'fr'));
  const grp = {late: [], run: [], wait: [], done: [], none: []};
  list.forEach(x => grp[cState(x[0], x[1])].push(x));
  const block = (t, k) => grp[k].length ? `<div class="sec">${t}</div><div class="kgrid">${grp[k].map(x => kCard(...x)).join('')}</div>` : '';
  $('#main').innerHTML = `<div class="kchips">${[['cours', 'En cours'], ['tous', 'Tous'], ['fini', 'Terminés']].map(v => `<button data-a="cmode" data-v="${v[0]}" class="kchip${mode === v[0] ? ' on' : ''}">${v[1]} <small>${n(v[0])}</small></button>`).join('')}</div>
   <div class="ktool"><select class="in" id="csort" aria-label="Trier">${[['near', 'Les plus proches'], ['livr', 'Par date de livraison'], ['contact', 'Contact récent'], ['nom', 'Par nom']].map(o => `<option value="${o[0]}" ${sort === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>
   ${list.length ? block('En retard', 'late') + block('En cours', 'run') + block('En attente', 'wait') + block('Sans date de livraison', 'none') + block('Terminés', 'done') : '<div class="empty">Aucun projet avec une date.</div>'}
   <p class="mute" style="text-align:center;margin:22px 0 8px">${list.length} projet${list.length > 1 ? 's' : ''} · tout est enregistré sur ce téléphone</p>`;
  const sel = $('#csort'); if (sel) sel.onchange = () => { S.settings.csort = sel.value; save(); rCompteur(); };
}
function kCard(p, c) {
  const st = cState(p, c);
  const head = [p.etude, p.loc].filter(Boolean).map(esc).join(' · ') || esc(p.statut || 'Projet');
  let a = '', b = '';
  if (c.future) a = `<div class="kq-l">Démarre dans</div><div class="ymd">${ymdHtml(c.startIn)}</div><div class="unit">contact le ${fd(p.dcontact)}</div>`;
  else if (p.dcontact) a = `<div class="kq-l">${c.done ? 'Durée totale' : 'Depuis le ' + fd(p.dcontact)}</div><div class="ymd">${ymdHtml(c.passe)}</div><div class="unit">écoulés${tot(c.passeDays)}</div>`;
  if (annule(p)) b = '<div class="kq-l">Annulé</div>';
  else if (c.done) b = p.dlivr && c.delta ? `<div class="kq-l">Livré</div><div class="ymd sm">${ymdHtml(c.deltaYmd)}</div><div class="unit">${c.delta > 0 ? 'de retard' : 'd\'avance'}${p.fin ? ' · terminé le ' + fd(p.fin) : ''}</div>` : `<div class="kq-l">Terminé</div><div class="unit">${p.fin ? 'le ' + fd(p.fin) : ''}</div>`;
  else if (c.lateDays != null) b = `<div class="kq-l">Livraison prévue le ${fd(p.dlivr)}</div><div class="ymd sm">${ymdHtml(c.late)}</div><div class="unit">de retard${tot(c.lateDays)}</div>`;
  else if (c.resteDays != null) b = `<div class="kq-l">Livraison le ${fd(p.dlivr)}</div><div class="ymd sm">${c.resteDays === 0 ? '<b>Aujourd\'hui</b>' : ymdHtml(c.reste)}</div><div class="unit">${c.resteDays === 0 ? '' : 'restants' + tot(c.resteDays)}</div>`;
  else b = `<div class="kq-l">Temps restant</div><div class="unit">pas de date de livraison</div>`;
  return `<button class="kcard" style="--c:${CCOL[st]}" data-a="open" data-id="${p.id}">
    <div class="hd"><span>${head}</span><span class="no">${esc(p.aff)}</span></div>
    <div class="tt">${esc(p.nom) || 'Sans nom'}</div>
    ${a ? `<div class="kq">${a}</div>` : ''}<div class="kq">${b}</div>${m3(p)}
    ${c.pct != null && !c.done ? `<div class="pg"><i style="width:${c.pct}%"></i></div>` : ''}</button>`;
}

/* ================= onglet Bilan ================= */
/* ================= onglet Financier ================= */
const MOIS = new Intl.DateTimeFormat('fr-FR', {month: 'short'});
const FF = [['reste', 'À encaisser', p => du(p) > 0], ['solde', 'Soldés', p => aMontant(p) && total(p) > 0 && reste(p) <= 0], ['tous', 'Tous', () => true], ['sans', 'Sans montant', p => !aMontant(p)], ['annule', 'Annulés', annule]];
function rFinancier() {
  const years = [...new Set(S.projects.map(anneeDe))].sort().reverse(), yr = S.settings.fAnnee || '';
  $('#hacts').innerHTML = `<select class="in" data-a="year" style="min-height:42px;padding:8px 10px;width:auto"><option value="">Tout</option>${years.map(y => `<option ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select>`;
  const l = S.projects.filter(p => !yr || anneeDe(p) === yr);
  if (!l.length) { $('#main').innerHTML = '<div class="empty">Pas encore de projet à compter.</div>'; return; }
  const sum = (f, a = l) => r3(a.reduce((x, p) => x + f(p), 0));
  const act = l.filter(p => !annule(p)), ann = l.filter(annule);
  const ht = sum(total, act), pay = sum(paye, act), rst = sum(du), pct = ht ? Math.min(100, Math.round(pay / ht * 100)) : 0;
  const nb = (a, m = 'projet') => `${a.length} ${m}${a.length > 1 ? 's' : ''}`;
  const dec = act.filter(p => p.decl), nde = act.filter(p => !p.decl), tva = act.filter(p => p.tva);
  const avs = act.filter(p => num(p.avance) > paye(p) && !isDone(p));
  // versements reçus, classés par date de paiement
  const vs = act.flatMap(p => (p.vers || []).filter(v => num(v.m)).map(v => ({p, d: v.d || '', m: num(v.m)}))).sort((a, b) => b.d.localeCompare(a.d));
  const now = new Date(), ms = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1), k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; ms.push({k, n: MOIS.format(d).replace('.', ''), v: r3(vs.filter(x => x.d.startsWith(k)).reduce((a, x) => a + x.m, 0))}); }
  const mx = Math.max(1, ...ms.map(m => m.v)), t12 = r3(ms.reduce((a, m) => a + m.v, 0));
  const cur = FF.find(f => f[0] === S.settings.ff) || FF[0];
  const list = l.filter(cur[2]).sort((a, b) => du(b) - du(a) || total(b) - total(a));
  $('#main').innerHTML = `<div class="fin">
    <small>Honoraires totaux</small><strong>${fm(ht)}</strong>
    <div class="fbar"><i style="width:${pct}%"></i></div>
    <div class="f2"><div><small>Payé · ${pct} %</small><b>${fm(pay)}</b></div><div><small>Reste à encaisser</small><b>${fm(rst)}</b></div></div></div>
   ${ann.length ? `<p class="mute" style="margin:8px 4px 0;font-size:14px">${nb(ann)} annulé${ann.length > 1 ? 's' : ''} (${fm(sum(total, ann))}) : pas compté${ann.length > 1 ? 's' : ''} ici.</p>` : ''}
   <div class="sec">Projet par projet</div>
   <div class="kchips">${FF.map(f => { const n = l.filter(f[2]).length; return n || f === cur ? `<button class="kchip ${f === cur ? 'on' : ''}" data-a="ff" data-v="${f[0]}">${f[1]}<small>${n}</small></button>` : ''; }).join('')}</div>
   <div class="plist" style="margin-top:0">${list.length ? list.map(fCard).join('') : `<div class="empty">${cur[0] === 'reste' ? 'Tout est encaissé 🎉' : 'Rien ici.'}</div>`}</div>
   <div class="sec">Reçu sur 12 mois · ${fm(t12)}</div>
   <div class="card mbars">${ms.map(m => `<div><em>${m.v ? Math.round(m.v) : ''}</em><i style="height:${m.v ? Math.max(4, Math.round(m.v / mx * 90)) : 2}px"${m.v ? '' : ' class="z"'}></i><span>${m.n}</span></div>`).join('')}</div>
   <div class="sec">Déclaré et TVA</div>
   <div class="kpis"><div class="kpi"><small>Déclaré</small><b>${fm(sum(total, dec))}</b><span class="mute">${nb(dec)}</span></div>
    <div class="kpi"><small>Non déclaré</small><b>${fm(sum(total, nde))}</b><span class="mute">${nb(nde)}</span></div>
    <div class="kpi"><small>TVA cochée</small><b>${nb(tva)}</b><span class="mute">jamais calculée</span></div>
    <div class="kpi"><small>Avances attendues</small><b>${fm(sum(p => num(p.avance) - paye(p), avs))}</b><span class="mute">${nb(avs)}</span></div></div>
   <div class="sec">Derniers versements reçus</div>
   <div class="card">${vs.length ? vs.slice(0, 10).map(v => `<button class="vl" data-a="open" data-id="${v.p.id}"><span class="grow"><b>${esc(v.p.nom) || 'Sans nom'}</b><small>${v.d ? fd(v.d) : 'sans date'}</small></span><b class="ok">+ ${fm(v.m)}</b></button>`).join('') : '<span class="mute">Aucun versement.</span>'}</div>`;
}
function fCard(p) {
  const pct = total(p) > 0 ? Math.min(100, Math.round(paye(p) / total(p) * 100)) : 0;
  const ck = (k, t) => `<button class="ck ${p[k] ? 'on' : ''}" data-a="fck" data-k="${k}" data-id="${p.id}" role="checkbox" aria-checked="${!!p[k]}"><i></i>${t}</button>`;
  return `<div class="pc" data-a="open" data-id="${p.id}">
    <div class="t"><span class="no">${esc(p.aff) || '—'}</span><span class="nm grow">${esc(p.nom) || 'Sans nom'}</span></div>
    <div class="sub">${[p.moa, p.statut].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div>
    ${m3(p)}${aMontant(p) && total(p) > 0 ? `<div class="bar"><b style="width:${pct}%"></b></div>` : ''}
    <div class="row wrap">${ck('decl', 'Déclaré')}${ck('tva', 'TVA')}<button class="btn sm pri" data-a="fvers" data-id="${p.id}" style="margin-left:auto">＋ Versement</button></div></div>`;
}
async function addVersement(id) {
  const p = S.projects.find(q => q.id === id); if (!p) return;
  const v = await dlg('Versement reçu', `<p class="mute" style="margin:0">${esc(p.nom) || 'Sans nom'}${du(p) > 0 ? ' · reste ' + fm(du(p)) : ''}</p><div class="f"><label>Montant (${esc(S.settings.devise)})</label><input class="in" type="number" inputmode="decimal" step="any" min="0" id="vm"></div><div class="f"><label>Date</label><input class="in" type="date" id="vd" value="${todayS()}"></div>`, [{t: 'Annuler', v: () => null}, {t: 'Ajouter', cls: 'pri', ok: 1, v: w => ({m: num($('#vm', w).value), d: $('#vd', w).value})}]);
  if (!v) return;
  if (!(v.m > 0)) return toast('Écris un montant.');
  (p.vers = p.vers || []).push({id: uid(), d: v.d, m: v.m});
  save(); render(); toast('Versement ajouté');
}

function rBilan() {
  const years = [...new Set(S.projects.map(p => (p.dcontact || iso(new Date(p.created || Date.now()))).slice(0, 4)))].sort().reverse();
  const yr = S.settings.fAnnee || '';
  const l = S.projects.filter(p => !yr || (p.dcontact || iso(new Date(p.created || Date.now()))).slice(0, 4) === yr);
  $('#hacts').innerHTML = `<select class="in" data-a="year" style="min-height:42px;padding:8px 10px;width:auto"><option value="">Toutes années</option>${years.map(y => `<option ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select>`;
  if (!l.length) { $('#main').innerHTML = '<div class="empty">Pas encore de données à compter.</div>'; return; }
  const sum = (f, a = l) => r3(a.reduce((x, p) => x + f(p), 0));
  const ok = l.filter(p => !annule(p)); // les projets annulés ne comptent pas dans l'argent
  const ht = sum(total, ok), pay = sum(paye, ok), rst = sum(du), dec = sum(p => p.decl ? total(p) : 0, ok);
  const avs = l.filter(p => num(p.avance) > paye(p) && !isDone(p));
  const scored = l.filter(p => p.score !== '' && p.score != null);
  const group = (k, nm) => {
    const NR = 'Non renseigné', keys = [...new Set(l.map(p => p[k] || NR))];
    const rows = keys.map(n => ({n, c: l.filter(p => (p[k] || NR) === n)})).map(o => ({...o, v: sum(total, o.c.filter(p => !annule(p)))})).sort((a, b) => b.v - a.v);
    const mx = Math.max(1, ...rows.map(r => r.v));
    return `<div class="sec">${nm}</div><div class="card hb">${rows.map(r => `<div><div class="l"><span>${esc(r.n)} <span class="mute">· ${r.c.length}</span></span><b>${fm(r.v)}</b></div><div class="bar2"><b style="width:${Math.round(r.v / mx * 100)}%;background:${(opt(k, r.n) || {c: 'var(--acc)'}).c}"></b></div></div>`).join('')}</div>`;
  };
  const imp = l.filter(p => du(p) > 0).sort((a, b) => du(b) - du(a));
  $('#main').innerHTML = `<div class="kpis">
    <div class="kpi"><small>Projets</small><b>${l.length}</b><span class="mute">${l.filter(p => !isDone(p)).length} en cours</span></div>
    <div class="kpi"><small>Honoraires</small><b>${fm(ht)}</b><span class="mute">hors annulés</span></div>
    <div class="kpi"><small>Encaissé</small><b>${fm(pay)}</b><span class="mute">${ht ? Math.round(pay / ht * 100) : 0} % du total</span></div>
    <div class="kpi"><small>Reste à encaisser</small><b style="color:var(--warn)">${fm(rst)}</b><span class="mute">${imp.length} projet${imp.length > 1 ? 's' : ''}</span></div>
    <div class="kpi"><small>Déclaré</small><b>${ht ? Math.round(dec / ht * 100) : 0} %</b><span class="mute">${fm(dec)} déclarés</span></div>
    <div class="kpi"><small>Non déclaré</small><b>${fm(r3(ht - dec))}</b></div>
    <div class="kpi"><small>Avances en attente</small><b>${avs.length}</b><span class="mute">${fm(sum(p => num(p.avance) - paye(p), avs))}</span></div>
    <div class="kpi"><small>Note moyenne</small><b>${scored.length ? Math.round(sum(p => num(p.score), scored) / scored.length) + '/100' : '—'}</b></div></div>
   ${group('cat', 'Par catégorie')}${group('type', 'Par type de marché')}${group('etude', 'Par type d\'études')}${group('statut', 'Par statut')}
   <div class="sec">À encaisser</div><div class="plist">${imp.length ? imp.map(p => `<button class="pc" data-a="open" data-id="${p.id}"><div class="t"><span class="no">${esc(p.aff)}</span><span class="nm grow">${esc(p.nom) || 'Sans nom'}</span></div><div class="money"><span class="mute">Payé ${fm(paye(p))} sur ${fm(total(p))}</span><b>${fm(reste(p))}</b></div></button>`).join('') : '<div class="empty">Tout est encaissé 🎉</div>'}</div>`;
}

/* ================= onglet Réglages ================= */
const PARAMS = [['cat', 'Catégories'], ['statut', 'Statuts'], ['type', 'Types de marché'], ['etude', 'Types d\'études'], ['liv', 'Livrables (suggestions)']];
function optList(k) {
  const l = S.opts[k] || [];
  return `<div>${l.map((o, i) => `<div class="oi"><span class="sw" style="background:${o.c}"></span><span class="nm">${esc(o.n)}${o.done ? ' <span class="mute">· terminé</span>' : ''}</span><button class="btn sm" data-a="oup" data-k="${k}" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn sm" data-a="odown" data-k="${k}" data-i="${i}" ${i === l.length - 1 ? 'disabled' : ''}>↓</button><button class="btn sm" data-a="oedit" data-k="${k}" data-i="${i}">Modifier</button></div>`).join('') || '<span class="mute">Aucune option.</span>'}</div><button class="btn sm" data-a="oadd" data-k="${k}" style="justify-self:start">＋ Ajouter une option</button>`;
}
function rReglages() {
  const s = S.settings;
  $('#main').innerHTML = `
  ${installEvt ? `<div class="banner"><span>Installe l'appli sur ton écran d'accueil pour l'ouvrir comme une vraie appli.</span><button class="btn sm pri" data-a="install">Installer</button></div>` : ''}
  <div class="sec">Taille du texte</div>
  <div class="card" style="display:grid;gap:12px"><div class="seg g4">${ZOOMS.map(z => `<button data-a="zoom" data-z="${z[0]}" class="${String(zoomNow()) === z[0] ? 'on' : ''}">${z[1]}</button>`).join('')}</div>
   <p class="mute" style="margin:0">Tout grandit ensemble : textes, boutons, cartes. Le réglage reste enregistré sur ce téléphone.</p></div>
  <div class="sec">Options de chaque paramètre</div>
  ${PARAMS.map(p => `<details class="set"><summary>${p[1]}<span class="mute" style="margin-left:auto;margin-right:10px;font-weight:500">${(S.opts[p[0]] || []).length}</span></summary><div>${optList(p[0])}</div></details>`).join('')}
  ${S.fields.map(f => f.kind === 'choix' ? `<details class="set"><summary>${esc(f.label)} (champ perso)<span class="mute" style="margin-left:auto;margin-right:10px;font-weight:500">${(S.opts['cf_' + f.id] || []).length}</span></summary><div>${optList('cf_' + f.id)}</div></details>` : '').join('')}
  <div class="sec">Champs personnalisés</div>
  <div class="card" style="display:grid;gap:10px">${S.fields.map(f => `<div class="oi"><span class="nm">${esc(f.label)} <span class="mute">· ${esc(f.kind)}</span></span><button class="btn sm bad" data-a="delfield" data-id="${f.id}">Supprimer</button></div>`).join('') || '<span class="mute">Ajoute tes propres champs (texte, nombre, date, choix, oui/non) : ils apparaissent dans la fiche et dans le tableau.</span>'}<button class="btn sm" data-a="addfield" style="justify-self:start">＋ Nouveau champ</button></div>
  <div class="sec">Calculs et affichage</div>
  <div class="card" style="display:grid;gap:12px"><div><div class="f"><label>Devise</label><input type="text" data-s="devise" value="${esc(s.devise)}"></div></div>
   <div class="f"><label>Thème</label><select data-s="theme">${[['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']].map(t => `<option value="${t[0]}" ${s.theme === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></div></div>
  <div class="sec">Sauvegarde</div>
  <div class="card" style="display:grid;gap:10px"><p class="mute" style="margin:0">Tes données restent dans ce téléphone. Aucun serveur, aucun mot de passe. Exporte régulièrement un fichier de secours et garde-le en lieu sûr (Drive, mail, ordinateur).${s.lastBackup ? ' Dernier export : ' + esc(dtfmt.format(new Date(s.lastBackup))) + '.' : ''}</p>
   <div class="row wrap"><button class="btn pri" data-a="export">Exporter (JSON)</button><button class="btn" data-a="csv">Exporter (Excel / CSV)</button><button class="btn" data-a="import">Importer un fichier</button></div></div>
  <p class="mute" style="text-align:center;margin:26px 0 0;font-size:14px">KBK · Affaires — ${S.projects.length} projet${S.projects.length > 1 ? 's' : ''} enregistré${S.projects.length > 1 ? 's' : ''}</p>`;
}
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.s; if (!k || !S) return;
  S.settings[k] = e.target.value; save();
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.s === 'theme') { applyTheme(); } if (e.target.dataset && e.target.dataset.a === 'year') { S.settings.fAnnee = e.target.value; save(); render(); } });

async function optEditor(k, i) {
  const o = i == null ? O('', PALETTE[(S.opts[k] || []).length % PALETTE.length]) : clone(S.opts[k][i]);
  const colors = k !== 'liv';
  const body = `<div class="f"><label>Nom</label><input class="in" type="text" id="on" value="${esc(o.n)}"></div>
   ${colors ? `<div class="f"><label>Couleur</label><div class="pal" id="opal">${PALETTE.map(c => `<button type="button" data-c="${c}" class="${c === o.c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div></div>` : ''}
   ${k === 'statut' ? `<label class="row" style="gap:10px"><input type="checkbox" id="odone" ${o.done ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--acc)"> Compte comme « terminé » (le compteur s'arrête)</label>` : ''}`;
  let col = o.c;
  const w = dlg(i == null ? 'Nouvelle option' : 'Modifier l\'option', body, [
    ...(i != null ? [{t: 'Supprimer', cls: 'bad', v: () => 'del'}] : []), {t: 'Annuler', v: () => null},
    {t: 'OK', cls: 'pri', v: d => ({n: $('#on', d).value.trim(), c: col, done: $('#odone', d) ? $('#odone', d).checked : undefined})}]);
  setTimeout(() => $$('#opal button').forEach(b => b.addEventListener('click', () => { col = b.dataset.c; $$('#opal button').forEach(x => x.classList.toggle('on', x === b)); })), 30);
  const r = await w;
  if (!r) return;
  const list = S.opts[k] || (S.opts[k] = []), field = k === 'liv' || k.startsWith('cf_') ? null : k;
  if (r === 'del') {
    const used = field ? S.projects.filter(p => p[field] === list[i].n).length : 0;
    if (used && !(await yes(`${used} projet(s) utilisent « ${list[i].n} ». Ils seront laissés sans valeur. Supprimer ?`))) return;
    if (field) S.projects.forEach(p => { if (p[field] === list[i].n) { p[field] = ''; if (field === 'statut') p.fin = ''; } });
    list.splice(i, 1);
  } else {
    if (!r.n) return;
    if (list.some((x, j) => j !== i && x.n.toLowerCase() === r.n.toLowerCase())) { toast('Cette option existe déjà.'); return; }
    if (i == null) list.push(O(r.n, r.c, r.done ? {done: true} : {}));
    else {
      const old = list[i].n; list[i] = O(r.n, r.c, r.done ? {done: true} : {});
      if (old !== r.n) {
        if (field) S.projects.forEach(p => { if (p[field] === old) p[field] = r.n; });
        if (k.startsWith('cf_')) S.projects.forEach(p => { if (p.cf && p.cf[k.slice(3)] === old) p.cf[k.slice(3)] = r.n; });
      }
      if (field === 'statut') S.projects.forEach(p => { if (p.statut === r.n) { if (r.done) { if (!p.fin) p.fin = todayS(); } else p.fin = ''; } });
    }
  }
  save(); render();
}

/* ================= export / import ================= */
function download(name, mime, data) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: mime})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function exportJson() {
  S.settings.lastBackup = new Date().toISOString(); save();
  download(`kbk-affaires-${todayS()}.json`, 'application/json', JSON.stringify(S, null, 1));
  toast('Fichier de sauvegarde prêt'); render();
}
function exportCsv() {
  const cols = colsDef().filter(c => c[0] !== 'N°');
  const rows = [['N°', ...cols.map(c => c[0])]];
  const clean = h => String(h).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\u00a0/g, ' ');
  S.projects.forEach(p => rows.push([p.aff, ...cols.map(c => clean(c[1](p)))]));
  rows[0].push('Notes'); S.projects.forEach((p, i) => rows[i + 1].push((p.notes || '').replace(/\n/g, ' ')));
  download(`kbk-affaires-${todayS()}.csv`, 'text/csv;charset=utf-8', '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'));
}
function importFile() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    let data; try { data = JSON.parse(await f.text()); if (!Array.isArray(data.projects)) throw 0; } catch (e) { toast('Fichier non reconnu.'); return; }
    const vide = !S.projects.length, r = vide ? 'replace' : await choose('Importer', `${data.projects.length} projet(s) dans le fichier, ${S.projects.length} dans l'appli.`, [['Fusionner', 'merge', 'pri'], ['Remplacer tout', 'replace', 'bad']]);
    if (!r) return;
    if (r === 'replace') { if (!vide && !(await yes('Tout remplacer par le contenu du fichier ? Les données actuelles seront perdues.'))) return; S = migrate(data); }
    else {
      const inc = migrate(clone(data));
      // même projet = même identifiant, ou même N° d'affaire : on met à jour au lieu de créer un doublon
      inc.projects.forEach(p => { let j = S.projects.findIndex(q => q.id === p.id); if (j < 0 && p.aff) j = S.projects.findIndex(q => String(q.aff).trim() === String(p.aff).trim()); if (j >= 0) S.projects[j] = Object.assign({}, p, {id: S.projects[j].id, jrn: (S.projects[j].jrn || []).concat(p.jrn || []), cf: Object.assign({}, S.projects[j].cf, p.cf)}); else S.projects.push(p); });
      for (const k of Object.keys(inc.opts)) { S.opts[k] = S.opts[k] || []; inc.opts[k].forEach(o => { if (!S.opts[k].some(x => x.n === o.n)) S.opts[k].push(o); }); }
      inc.fields.forEach(f => { if (!S.fields.some(x => x.id === f.id)) S.fields.push(f); });
    }
    corrige(); save(); applyTheme(); render(); toast('Import terminé');
  };
  i.click();
}
/* ================= clics ================= */
const ACT = {
  tab: t => { S.settings.tab = t.dataset.t; save(); scrollTo(0, 0); render(); },
  open: t => openEditor(t.dataset.id),
  view: t => { S.settings.view = t.dataset.v; save(); rProjets(); },
  filters: openFilters,
  clearf: () => { const q = S.settings.flt.q; S.settings.flt = q ? {q} : {}; save(); closeSheet(); render(); },
  closesheet: async () => { if (sheetGuard && sheetGuard() && !(await yes('Abandonner les modifications non enregistrées ?'))) return; closeSheet(); render(); },
  saveproj: saveProject,
  delproj: async () => { if (!(await yes(`Supprimer « ${D.nom || D.aff} » ? C'est définitif.`, 'Supprimer'))) return; S.projects = S.projects.filter(p => p.id !== D.id); save(); D = null; closeSheet(); render(); toast('Projet supprimé'); },
  addvers: () => { D.vers.push({id: uid(), d: todayS(), m: ''}); eVers(); eRefresh(); },
  delvers: t => { D.vers.splice(+t.dataset.i, 1); eVers(); eRefresh(); },
  addliv: () => { const i = $('#newliv'), v = i.value.trim(); if (!v) return; D.liv.push({id: uid(), t: v, ok: false}); i.value = ''; eLivs();
    if (!S.opts.liv.some(o => o.n.toLowerCase() === v.toLowerCase())) { S.opts.liv.push(O(v, PALETTE[8])); save(); $('#livsug').innerHTML = S.opts.liv.map(o => `<option value="${esc(o.n)}">`).join(''); } },
  delliv: t => { D.liv.splice(+t.dataset.i, 1); eLivs(); },
  noscore: () => { D.score = ''; $('#scr').value = 0; eRefresh(); },
  addjr: () => { const i = $('#newjr'), v = i.value.trim(); if (!v) return; D.jrn.push({id: uid(), ts: Date.now(), t: v}); i.value = ''; eJrn(); },
  editjr: async t => { const j = D.jrn.find(x => x.id === t.dataset.id), v = await multi('Modifier l\'entrée', j.t); if (v) { j.t = v; eJrn(); } },
  deljr: async t => { if (await yes('Supprimer cette entrée du journal ?')) { D.jrn = D.jrn.filter(x => x.id !== t.dataset.id); eJrn(); } },
  addcol: async () => { const k = S.settings.kgroup, n = await ask('Nouvelle colonne', '', 'Nom'); if (!n) return; if (!(S.opts[k] || []).some(o => o.n.toLowerCase() === n.toLowerCase())) { S.opts[k].push(O(n, PALETTE[S.opts[k].length % PALETTE.length])); save(); } rPBox(); },
  tsort: t => { const i = +t.dataset.i; tsort = {i, d: tsort.i === i ? -tsort.d : 1}; rPBox(); },
  calprev: () => { CM.m--; if (CM.m < 0) { CM.m = 11; CM.y--; } rCompteur(); },
  calnext: () => { CM.m++; if (CM.m > 11) { CM.m = 0; CM.y++; } rCompteur(); },
  calnow: () => { const d = new Date(); CM = {y: d.getFullYear(), m: d.getMonth(), sel: todayS()}; rCompteur(); },
  calday: t => { CM.sel = t.dataset.d; rCompteur(); },
  cmode: t => { S.settings.cmode = t.dataset.v; save(); rCompteur(); },
  oadd: t => optEditor(t.dataset.k, null),
  oedit: t => optEditor(t.dataset.k, +t.dataset.i),
  oup: t => { const l = S.opts[t.dataset.k], i = +t.dataset.i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); keepOpen(t.dataset.k); },
  odown: t => { const l = S.opts[t.dataset.k], i = +t.dataset.i; [l[i + 1], l[i]] = [l[i], l[i + 1]]; save(); keepOpen(t.dataset.k); },
  addfield: async () => {
    const r = await dlg('Nouveau champ', `<div class="f"><label>Nom du champ</label><input class="in" type="text" id="fn"></div><div class="f"><label>Type</label><select class="in" id="fk"><option value="texte">Texte</option><option value="nombre">Nombre</option><option value="date">Date</option><option value="choix">Choix (liste d'options)</option><option value="oui">Oui / non</option></select></div>`, [{t: 'Annuler', v: () => null}, {t: 'Créer', cls: 'pri', v: d => ({label: $('#fn', d).value.trim(), kind: $('#fk', d).value})}]);
    if (!r || !r.label) return; const f = {id: uid(), label: r.label, kind: r.kind}; S.fields.push(f); if (f.kind === 'choix') S.opts['cf_' + f.id] = []; save(); render();
  },
  delfield: async t => { const f = S.fields.find(x => x.id === t.dataset.id); if (!(await yes(`Supprimer le champ « ${f.label} » et ses valeurs dans tous les projets ?`))) return; S.fields = S.fields.filter(x => x !== f); delete S.opts['cf_' + f.id]; S.projects.forEach(p => { delete p.cf[f.id]; }); save(); render(); },
  zoom: t => { applyZoom(t.dataset.z); render(); },
  fsm: () => stepZoom(-.1), fsp: () => stepZoom(.1),
  ff: t => { S.settings.ff = t.dataset.v; save(); render(); },
  fck: t => { const p = S.projects.find(q => q.id === t.dataset.id); if (!p) return; p[t.dataset.k] = !p[t.dataset.k]; save(); render(); },
  fvers: t => addVersement(t.dataset.id),
  export: exportJson, csv: exportCsv, import: importFile,
  install: async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); }
};
function keepOpen(k) { const idx = PARAMS.findIndex(p => p[0] === k); render(); const d = $$('details.set')[idx >= 0 ? idx : 0]; if (d) d.open = true; }
document.addEventListener('click', e => {
  if (e.target.closest('[data-grip]') || Date.now() - dragEnd < 500) return;
  const tgl = e.target.closest('[data-tg]');
  if (tgl && D && sheetOpen) { const k = tgl.dataset.tg, on = !(k.startsWith('cf:') ? D.cf[k.slice(3)] : D[k]); setK(k, on); tgl.classList.toggle('on', on); eRefresh(); return; }
  const t = e.target.closest('[data-a]');
  if (!t || t.tagName === 'SELECT' || t.tagName === 'OPTION') return;
  const f = ACT[t.dataset.a]; if (f) { e.preventDefault(); f(t, e); }
});
$('#fab').addEventListener('click', () => openEditor(null));

boot();
