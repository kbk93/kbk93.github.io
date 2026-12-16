/* Compteur — compte à rebours / compteur de jours, hors-ligne d abord, sauvegarde en option dans un gist GitHub privé. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY = 864e5;
const LS = 'compteur.v1', LSD = 'compteur.dirty';

/* ---------- icônes ---------- */
const IC = {
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  heart:'<path d="M12 20s-7.5-4.6-9.2-9.3C1.7 7.4 4 4.5 7.2 4.5c2 0 3.6 1.2 4.8 2.9 1.2-1.7 2.8-2.9 4.8-2.9 3.2 0 5.5 2.9 4.4 6.2C19.5 15.4 12 20 12 20z"/>',
  cake:'<path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1 4 0M12 12V8M12 5.5c.8-.8 1-1.8 0-2.5-1 .7-.8 1.7 0 2.5z"/>',
  plane:'<path d="M10.5 13.5 3 11l1.5-1.5 8 1 4-4.5c1-1 2.6-1.4 3.2-.7s.3 2.2-.7 3.2l-4.5 4 1 8L14 22l-2.5-7.5L8 18v3l-1.5 1-1-3.5L2 17.5 3 16h3z"/>',
  home:'<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  grad:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
  gift:'<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-1-3-5-4-5-1.5S12 8 12 8zm0 0c1-3 5-4 5-1.5S12 8 12 8z"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  bag:'<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  car:'<path d="M5 17H3v-5l2-5h14l2 5v5h-2M5 12h14"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',
  pen:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10zM12 3v4M21 10l-5 0M15 21l-.5-6.5M9 21l.5-6.5M3 10h5"/>',
  baby:'<circle cx="12" cy="8" r="4"/><path d="M6 21c0-3.5 2.7-6 6-6s6 2.5 6 6M10.5 8h.01M13.5 8h.01"/>',
  hosp:'<path d="M12 6v12M6 12h12"/><rect x="3" y="3" width="18" height="18" rx="4"/>'
};
const UI = {
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  rep:'<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
  pin:'<path d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7"/>',
  edit:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  arch:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  dl:'<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  rows:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus:'<path d="M12 5v14M5 12h14"/>'
};
const svg = (p, c = 'i') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const COLORS = ['#ff5a3c','#e8365d','#c2389e','#7c4dff','#3d5afe','#0088d1','#00a3a3','#1f9d6b','#7cb342','#f2a900','#ff7a00','#8d6e63','#546e7a','#2b2f3a'];

/* ---------- état ---------- */
let S, dirty;
function blank() {
  const t = Date.now();
  const cats = {};
  [['Perso','#7c4dff'],['Travail','#0088d1'],['Famille','#e8365d'],['Anniversaires','#f2a900'],['Fêtes','#1f9d6b']]
    .forEach(([name,color],i) => { const id = 'c' + i; cats[id] = {id, name, color, order:i, updated:t}; });
  return {events:{}, cats, settings:{theme:'auto', sort:'near', view:'cards', k:4, showArch:false, cat:'all', notif:false, account:null, lastSync:0}};
}
function load() {
  try { S = JSON.parse(localStorage.getItem(LS)) || blank(); } catch { S = blank(); }
  S.events ||= {}; S.cats ||= {}; S.settings = {...blank().settings, ...(S.settings||{})};
  try { dirty = new Set(JSON.parse(localStorage.getItem(LSD)) || []); } catch { dirty = new Set(); }
  if (S.settings.account && !S.settings.gh) S.settings.account = null; // ancien compte abandonné, les données restent ici
}
function persist() {
  try { localStorage.setItem(LS, JSON.stringify(S)); localStorage.setItem(LSD, JSON.stringify([...dirty])); }
  catch (e) { toast('Mémoire du téléphone pleine : retire quelques photos'); }
  snapToIDB();
}
function touch(kind, obj) { obj.updated = Date.now(); dirty.add(kind + ':' + obj.id); persist(); render(); queueSync(); }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const evs = () => Object.values(S.events).filter(e => !e.deleted);
const cats = () => Object.values(S.cats).filter(c => !c.deleted).sort((a,b) => (a.order??0) - (b.order??0) || a.name.localeCompare(b.name));

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const dd = (a, b) => Math.round((b - a) / DAY);
const fmtLong = new Intl.DateTimeFormat('fr-FR', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
const fmtShort = new Intl.DateTimeFormat('fr-FR', {weekday:'short', day:'numeric', month:'short', year:'numeric'});
const fmtDM = new Intl.DateTimeFormat('fr-FR', {day:'numeric', month:'short'});
const clampDay = (y, m, d) => new Date(y, m, Math.min(d, new Date(y, m+1, 0).getDate()));
function occAfter(ev, from) {
  const b = parseD(ev.date);
  if (ev.repeat === 'none' || !ev.repeat || b >= from) return b;
  if (ev.repeat === 'yearly') { let c = clampDay(from.getFullYear(), b.getMonth(), b.getDate()); if (c < from) c = clampDay(from.getFullYear()+1, b.getMonth(), b.getDate()); return c; }
  if (ev.repeat === 'monthly') { let c = clampDay(from.getFullYear(), from.getMonth(), b.getDate()); if (c < from) c = clampDay(from.getFullYear(), from.getMonth()+1, b.getDate()); return c; }
  if (ev.repeat === 'weekly') { const k = Math.ceil(dd(b, from) / 7); return new Date(b.getFullYear(), b.getMonth(), b.getDate() + 7*k); }
  return b;
}
function occBefore(ev, occ) {
  const b = parseD(ev.date);
  if (ev.repeat === 'yearly') return clampDay(occ.getFullYear()-1, b.getMonth(), b.getDate());
  if (ev.repeat === 'monthly') return clampDay(occ.getFullYear(), occ.getMonth()-1, b.getDate());
  if (ev.repeat === 'weekly') return new Date(occ.getFullYear(), occ.getMonth(), occ.getDate()-7);
  return null;
}
function diffYMD(a, b) { // a <= b
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return {y, m, d};
}
const plural = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
function info(ev) {
  const t = today(), base = parseD(ev.date), occ = occAfter(ev, t);
  const days = dd(t, occ);
  const mode = days > 0 ? 'until' : days < 0 ? 'since' : 'today';
  const nth = ev.repeat === 'yearly' && base < occ ? occ.getFullYear() - base.getFullYear() : 0;
  let pct = null;
  if (mode === 'until') {
    const start = occBefore(ev, occ) || new Date(ev.created || Date.now());
    const s0 = start > t ? t : start, tot = occ - s0;
    pct = tot > 0 ? Math.min(100, Math.max(0, (t - s0) / tot * 100)) : 0;
  }
  return {t, base, occ, days, abs: Math.abs(days), mode, nth, pct};
}
function countLabel(ev, I) {
  if (I.mode === 'today') return {html:'<b>Jour J</b>', unit: I.nth ? `${I.nth}${I.nth===1?'er':'e'} anniversaire` : "C'est aujourd'hui", text:'Jour J'};
  const [a, b] = I.mode === 'until' ? [I.t, I.occ] : [I.occ, I.t], r = diffYMD(a, b);
  const parts = [];
  if (r.y) parts.push([r.y, r.y > 1 ? 'ans' : 'an']);
  if (r.m) parts.push([r.m, 'mois']);
  if (r.d) parts.push([r.d, r.d > 1 ? 'jours' : 'jour']);
  const join = arr => arr.length > 1 ? arr.slice(0, -1).join(', ') + ' et ' + arr[arr.length-1] : arr[0];
  const html = join(parts.map(([n, w]) => `<b>${n}</b> ${w}`)), text = join(parts.map(([n, w]) => `${n} ${w}`));
  const tail = I.mode === 'until' ? (parts.length === 1 && r.d === 1 && !r.y && !r.m ? "c'est demain" : 'restants') : (I.abs === 1 ? "c'était hier" : 'écoulés');
  const unit = tail + (I.abs >= 30 ? ` · ${I.abs.toLocaleString('fr-FR')} jours au total` : '');
  return {html, unit, text: text + ' ' + tail};
}
/* ---------- rendu ---------- */
function filtered() {
  const q = $('#q').value.trim().toLowerCase(), c = S.settings.cat;
  return evs().filter(e => (S.settings.showArch ? true : !e.archived)
    && (c === 'all' || e.cat === c)
    && (!q || (e.title + ' ' + (e.note||'')).toLowerCase().includes(q)));
}
function sortList(list) {
  const s = S.settings.sort;
  const withI = list.map(e => [e, info(e)]);
  if (s === 'name') withI.sort((a,b) => a[0].title.localeCompare(b[0].title, 'fr'));
  else if (s === 'created') withI.sort((a,b) => (b[0].created||0) - (a[0].created||0));
  else if (s === 'date') withI.sort((a,b) => a[1].occ - b[1].occ);
  else withI.sort((a,b) => a[1].abs - b[1].abs);
  return withI;
}
function card(e, I) {
  const c = S.cats[e.cat], L = countLabel(e, I);
  const style = e.photo ? `style="background-image:url('${e.photo}')"` : `style="--c:${esc(e.color || c?.color || '#3a3f4b')}"`;
  const when = I.mode === 'since' && e.repeat === 'none' ? 'depuis le ' + fmtShort.format(I.occ) : fmtShort.format(I.occ);
  return `<button class="card${e.photo?' ph':''}${I.mode==='today'?' today':''}" ${style} data-id="${esc(e.id)}">
    <div class="hd">${svg(IC[e.icon] || IC.star)}<span>${esc(c?.name || 'Sans catégorie')}</span>
      <span class="tags">${e.pinned?svg(UI.pin):''}${e.repeat&&e.repeat!=='none'?svg(UI.rep):''}${e.reminders?.length?svg(UI.bell):''}</span></div>
    <div class="mid"><div class="tt">${esc(e.title)}</div><div class="meta">${esc(when)}${I.nth?` · ${I.nth} ${I.nth>1?'ans':'an'}`:''}</div></div>
    <div class="row"><div class="ymd">${L.html}</div><div class="unit">${esc(L.unit)}</div></div>
    ${I.pct !== null ? `<div class="pg"><i style="width:${I.pct.toFixed(1)}%"></i></div>` : ''}
  </button>`;
}
function renderChips() {
  const all = evs().filter(e => S.settings.showArch || !e.archived);
  const n = id => all.filter(e => e.cat === id).length;
  $('#chips').innerHTML = `<button class="chip${S.settings.cat==='all'?' on':''}" data-cat="all">Tous <small>${all.length}</small></button>`
    + cats().map(c => `<button class="chip${S.settings.cat===c.id?' on':''}" data-cat="${esc(c.id)}" style="--c:${esc(c.color)}"><i></i>${esc(c.name)} <small>${n(c.id)}</small></button>`).join('')
    + `<button class="chip" data-cat="__manage">${svg(UI.plus)}Catégories</button>`;
}
function upcomingReminders(limit = 4) {
  const now = Date.now(), out = [];
  evs().filter(e => !e.archived && e.reminders?.length).forEach(e => {
    remindersOf(e, today()).forEach(r => { if (r.at >= now && r.at < now + 31*DAY) out.push({e, ...r}); });
  });
  return out.sort((a,b) => a.at - b.at).slice(0, limit);
}
function render() {
  document.documentElement.dataset.theme = S.settings.theme === 'auto' ? '' : S.settings.theme;
  if (S.settings.theme === 'auto') delete document.documentElement.dataset.theme;
  document.documentElement.style.setProperty('--k', S.settings.k || 4);
  renderChips();
  const list = sortList(filtered());
  const m = $('#main');
  if (!evs().length) {
    m.innerHTML = `<div class="empty">${svg(UI.cal)}<h2>Rien à compter pour l'instant</h2>
      <p>Ajoute un anniversaire, un voyage, une date de rendu, ou le jour où tu as arrêté quelque chose.</p>
      <button class="btn" data-act="new">${svg(UI.plus)}Premier événement</button>
      <p style="margin-top:14px"><button class="btn ghost" data-act="demo">Voir avec des exemples</button></p></div>`;
    syncUI(); return;
  }
  const pins = list.filter(([e]) => e.pinned && !e.archived);
  const rest = list.filter(([e]) => !(e.pinned && !e.archived));
  const up = rest.filter(([,I]) => I.mode !== 'since'), past = rest.filter(([,I]) => I.mode === 'since');
  const cls = 'grid' + (S.settings.view === 'list' ? ' list' : '');
  const rem = upcomingReminders();
  m.innerHTML = `
    <div class="toolbar">
      <select id="sortSel" aria-label="Trier">
        ${[['near','Les plus proches'],['date','Par date'],['name','Par nom'],['created','Ajout récent']].map(([v,l]) => `<option value="${v}"${S.settings.sort===v?' selected':''}>${l}</option>`).join('')}
      </select><span class="sp"></span>
      <button class="ib" data-act="fs-" aria-label="Texte plus petit">A−</button>
      <button class="ib" data-act="fs+" aria-label="Texte plus grand">A+</button>
      <button class="ib" data-act="view" aria-label="Changer l'affichage">${svg(S.settings.view==='list'?UI.grid:UI.rows)}</button>
    </div>
    ${pins.length ? `<div class="sec"><h2>Épinglés</h2></div><div class="pins">${pins.map(([e,I]) => card(e,I)).join('')}</div>` : ''}
    ${up.length ? `<div class="sec"><h2>À venir</h2></div><div class="${cls}">${up.map(([e,I]) => card(e,I)).join('')}</div>` : ''}
    ${rem.length ? `<div class="sec"><h2>Prochains rappels</h2></div><div class="remind">${rem.map(r => `<div style="--c:${esc(r.e.color||S.cats[r.e.cat]?.color||'#888')}"><i></i><span>${esc(r.e.title)} <small style="color:var(--mute)">· ${r.d===0?'jour J':'J-'+r.d}</small></span><time>${esc(fmtDM.format(r.at))} · ${pad(new Date(r.at).getHours())}:${pad(new Date(r.at).getMinutes())}</time></div>`).join('')}</div>` : ''}
    ${past.length ? `<div class="sec"><h2>Depuis</h2></div><div class="${cls}">${past.map(([e,I]) => card(e,I)).join('')}</div>` : ''}
    ${!list.length ? `<div class="empty"><h2>Aucun résultat</h2><p>Rien ne correspond à ce filtre.</p></div>` : ''}
    <p class="note">${S.settings.showArch ? 'Les archives sont affichées · ' : ''}${evs().length} événement${evs().length>1?'s':''} · tout est enregistré sur ce téléphone</p>`;
  syncUI();
}

/* ---------- feuilles (dialog) ---------- */
const dlg = $('#dlg'), body = $('#dlgBody');
let sheetOpen = false;
function openSheet(html, onMount) {
  body.innerHTML = `<div class="grab"></div>` + html;
  if (!dlg.open) { dlg.showModal(); if (!sheetOpen) { history.pushState({sheet:1}, ''); sheetOpen = true; } }
  dlg.scrollTop = 0; onMount?.();
}
function closeSheet(fromPop) {
  if (dlg.open) dlg.close();
  stopTick();
  if (sheetOpen && !fromPop) { sheetOpen = false; history.back(); } else sheetOpen = false;
}
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
addEventListener('popstate', () => { if (dlg.open) closeSheet(true); });

/* détail */
let tick = null;
const stopTick = () => { clearInterval(tick); tick = null; };
function detail(id) {
  const e = S.events[id]; if (!e) return;
  const I = info(e), L = countLabel(e, I), c = S.cats[e.cat];
  const target = new Date(I.occ); if (e.time) { const [h,mi] = e.time.split(':'); target.setHours(+h, +mi); }
  const [a,b] = I.mode === 'until' ? [I.t, I.occ] : [I.occ, I.t]; const r = diffYMD(a, b);
  const milestones = [100,200,365,500,1000,1500,2000,2500,3000,5000,10000];
  let ms = '';
  if (I.mode === 'since') { const nx = milestones.find(x => x > I.abs) || (Math.floor(I.abs/1000)+1)*1000; const dt = new Date(I.occ); dt.setDate(dt.getDate()+nx); ms = `Cap des <b>${nx.toLocaleString('fr-FR')} jours</b> le ${esc(fmtLong.format(dt))}, dans ${plural(nx - I.abs,'jour')}.`; }
  else if (I.nth) ms = `Ce sera le <b>${I.nth}${I.nth===1?'er':'e'} anniversaire</b> (date d'origine : ${esc(fmtLong.format(I.base))}).`;
  const heroStyle = e.photo ? `style="background-image:url('${e.photo}')"` : `style="--c:${esc(e.color || c?.color || '#3a3f4b')}"`;
  openSheet(`
    <div class="hero${e.photo?' ph':''}" ${heroStyle}>
      <div class="tt">${esc(e.title)}</div>
      <div class="ymd">${L.html}</div><div class="unit">${esc(L.unit)}</div>
      <div class="meta">${esc(fmtLong.format(I.occ))}${e.time?' à '+esc(e.time):''} · ${esc(c?.name||'Sans catégorie')}${e.repeat&&e.repeat!=='none'?' · '+({yearly:'chaque année',monthly:'chaque mois',weekly:'chaque semaine'}[e.repeat]):''}</div>
    </div>
    <div class="facts">
      <div class="w"><b class="num" id="live">…</b><span>${I.mode==='until'?'compte à rebours exact':'temps écoulé exact'}</span></div>
      <div><b class="num">${[r.y&&r.y+' a', r.m&&r.m+' m', (r.d||(!r.y&&!r.m))&&r.d+' j'].filter(Boolean).join(' ')}</b><span>années, mois, jours</span></div>
      <div><b class="num">${Math.floor(I.abs/7)} sem ${I.abs%7} j</b><span>semaines</span></div>
      <div><b class="num">${(I.abs*24).toLocaleString('fr-FR')}</b><span>heures</span></div>
      <div><b class="num">${(I.abs*1440).toLocaleString('fr-FR')}</b><span>minutes</span></div>
    </div>
    ${ms ? `<div class="ms">${ms}</div>` : ''}
    ${e.reminders?.length ? `<div class="ms">${svg(UI.bell)} Rappels : ${e.reminders.map(d => d ? (d===1?'la veille':d===7?'1 semaine avant':d===30?'1 mois avant':d+' jours avant') : 'le jour J').join(', ')}, à ${esc(e.remTime||'09:00')}</div>` : ''}
    ${e.note ? `<div class="notes">${esc(e.note)}</div>` : ''}
    <div class="list2">
      <button data-act="edit" data-id="${esc(id)}">${svg(UI.edit)}Modifier</button>
      <button data-act="pin" data-id="${esc(id)}">${svg(UI.pin)}${e.pinned?'Désépingler':'Épingler en haut'}</button>
      <a href="${esc(gcalUrl(e))}" target="_blank" rel="noopener">${svg(UI.cal)}Google Agenda (alertes et mails)</a>
      <button data-act="ics" data-id="${esc(id)}">${svg(UI.dl)}Fichier calendrier (.ics) avec alertes</button>
      <button data-act="share" data-id="${esc(id)}">${svg(UI.share)}Partager</button>
      <button data-act="dup" data-id="${esc(id)}">${svg(UI.copy)}Dupliquer</button>
      <button data-act="arch" data-id="${esc(id)}">${svg(UI.arch)}${e.archived?'Sortir des archives':'Archiver'}</button>
      <button class="dg" data-act="del" data-id="${esc(id)}">${svg(UI.trash)}Supprimer</button>
    </div>`, () => {
      const live = $('#live');
      const upd = () => { let s = Math.abs(Math.round((target - Date.now())/1000)); const d = Math.floor(s/86400); s %= 86400; live.textContent = `${d} j ${pad(Math.floor(s/3600))} h ${pad(Math.floor(s%3600/60))} min ${pad(s%60)} s`; };
      upd(); stopTick(); tick = setInterval(upd, 1000);
    });
}

/* édition */
let draft = null;
const REMS = [[0,'Le jour J'],[1,'La veille'],[3,'3 jours avant'],[7,'1 semaine avant'],[30,'1 mois avant']];
function edit(id, preset) {
  const e = id ? S.events[id] : null;
  draft = e ? structuredClone(e) : {id:uid(), title:'', date:ymd(new Date(Date.now()+30*DAY)), time:'', cat: S.settings.cat !== 'all' ? S.settings.cat : (cats()[0]?.id||''), color:'', icon:'star', repeat:'none', format:'days', reminders:[1], remTime:'09:00', note:'', photo:'', pinned:false, archived:false, created:Date.now(), ...preset};
  const cOpts = cats().map(c => `<option value="${esc(c.id)}"${draft.cat===c.id?' selected':''}>${esc(c.name)}</option>`).join('');
  openSheet(`
    <div class="shh"><h2>${e ? 'Modifier' : 'Nouvel événement'}</h2><button class="ib" data-act="close" aria-label="Fermer">${svg(UI.x)}</button></div>
    <form id="evForm" autocomplete="off">
      <label class="f" for="fTitle">Titre</label>
      <input class="in" id="fTitle" required maxlength="80" value="${esc(draft.title)}" placeholder="Ex. Anniversaire de maman">
      <div class="two">
        <div><label class="f" for="fDate">Date</label><input class="in" type="date" id="fDate" required value="${esc(draft.date)}"></div>
        <div><label class="f" for="fTime">Heure (option)</label><input class="in" type="time" id="fTime" value="${esc(draft.time)}"></div>
      </div>
      <div class="seg" id="quick" style="margin-top:8px">
        <button type="button" data-q="0">Aujourd'hui</button><button type="button" data-q="7">+1 sem</button><button type="button" data-q="30">+1 mois</button><button type="button" data-q="365">+1 an</button>
      </div>
      <label class="f" for="fCat">Catégorie</label>
      <select class="in" id="fCat"><option value="">Sans catégorie</option>${cOpts}<option value="__new">+ Nouvelle catégorie…</option></select>
      <input class="in" id="fNewCat" placeholder="Nom de la nouvelle catégorie" style="display:none;margin-top:8px" maxlength="30">
      <label class="f">Répétition</label>
      <div class="seg" data-k="repeat">${[['none','Une fois'],['yearly','Chaque année'],['monthly','Chaque mois'],['weekly','Chaque semaine']].map(([v,l]) => `<button type="button" data-v="${v}" class="${draft.repeat===v?'on':''}">${l}</button>`).join('')}</div>
      <label class="f">Rappels</label>
      <div class="seg" id="rems">${REMS.map(([v,l]) => `<button type="button" data-r="${v}" class="${draft.reminders.includes(v)?'on':''}">${l}</button>`).join('')}</div>
      <div class="two" style="margin-top:8px"><div><label class="f" for="fRemT" style="margin-top:4px">Heure des rappels</label><input class="in" type="time" id="fRemT" value="${esc(draft.remTime||'09:00')}"></div><div></div></div>
      <label class="f">Couleur</label>
      <div class="sw" id="sw"><button type="button" data-c="" style="--c:conic-gradient(#ff5a3c,#7c4dff,#0088d1,#1f9d6b,#f2a900,#ff5a3c)" class="${!draft.color?'on':''}" aria-label="Couleur de la catégorie"></button>${COLORS.map(c => `<button type="button" data-c="${c}" style="--c:${c}" class="${draft.color===c?'on':''}" aria-label="Couleur ${c}"></button>`).join('')}</div>
      <label class="f">Icône</label>
      <div class="icons" id="icons">${Object.entries(IC).map(([k,p]) => `<button type="button" data-ic="${k}" class="${draft.icon===k?'on':''}" aria-label="${k}">${svg(p)}</button>`).join('')}</div>
      <label class="f">Photo de fond</label>
      <div class="photo"><div class="pv" id="pv" style="${draft.photo?`background-image:url('${draft.photo}')`:''}"></div>
        <button type="button" class="btn ghost" data-act="photo">Choisir</button>
        <button type="button" class="btn ghost" data-act="nophoto" ${draft.photo?'':'hidden'} id="noPh">Retirer</button></div>
      <label class="f" for="fNote">Note</label>
      <textarea class="in" id="fNote" maxlength="1000" placeholder="Adresse, idée de cadeau, numéro de dossier…">${esc(draft.note)}</textarea>
      <div class="acts">${e ? `<button type="button" class="btn ghost" data-act="close">Annuler</button>` : ''}<button class="btn" type="submit">${e ? 'Enregistrer' : 'Ajouter'}</button></div>
    </form>`, () => { if (!e) setTimeout(() => $('#fTitle').focus(), 250); });
}
function saveDraft() {
  const t = $('#fTitle').value.trim(); if (!t || !$('#fDate').value) return toast('Il faut un titre et une date');
  let cat = $('#fCat').value;
  if (cat === '__new') {
    const name = $('#fNewCat').value.trim(); if (!name) return toast('Donne un nom à la catégorie');
    const c = {id:uid(), name, color: COLORS[cats().length % COLORS.length], order: cats().length};
    S.cats[c.id] = c; cat = c.id; c.updated = Date.now(); dirty.add('c:' + c.id);
  }
  Object.assign(draft, {title:t, date:$('#fDate').value, time:$('#fTime').value, cat, note:$('#fNote').value.trim(), remTime:$('#fRemT').value || '09:00'});
  draft.reminders.sort((a,b) => a-b);
  const isNew = !S.events[draft.id];
  S.events[draft.id] = draft; touch('e', draft);
  closeSheet(); toast(isNew ? 'Événement ajouté' : 'Modifications enregistrées');
  if (draft.reminders.length && !S.settings.notif && 'Notification' in window && Notification.permission === 'default') setTimeout(askNotif, 600);
}

/* catégories & réglages */
function settings() {
  const acc = S.settings.account;
  openSheet(`
    <div class="shh"><h2>Réglages</h2><button class="ib" data-act="close" aria-label="Fermer">${svg(UI.x)}</button></div>
    <div class="set"><h3>Sauvegarde en ligne</h3>
      ${S.settings.gh ? `<p>Sauvegardé sur ton GitHub (<b>${esc(S.settings.gh.login)}</b>), dans un fichier privé à part, invisible sur ton site. Tout marche hors-ligne : les changements partent dès que le réseau revient.</p>
        <p id="syncInfo">${esc(syncLabel(true))}</p>
        <div class="acts" style="margin-top:0"><button class="btn" data-act="syncnow">Synchroniser</button><button class="btn ghost" data-act="logout">Déconnecter</button></div>`
      : `<p>Automatique : chaque fois que tu te connectes à ta page admin pour publier, tes compteurs sont sauvegardés sur ton GitHub, chiffrés et hors du site. Sur un nouveau téléphone, il suffit de te connecter à l'admin pour tout retrouver. Rien d'autre à faire.</p>
        <p id="syncInfo">${esc(syncLabel(true))}</p>`}
    </div>
    <div class="set"><h3>Rappels</h3>
      <p>${'Notification' in window ? (Notification.permission === 'granted' ? 'Notifications activées. Le téléphone vérifie les rappels même appli fermée (Chrome décide de la fréquence, en général une à deux fois par jour). Pour une alerte à l\'heure pile ou un mail, ajoute l\'événement à Google Agenda depuis sa fiche.' : Notification.permission === 'denied' ? 'Les notifications sont bloquées : réactive-les dans les réglages de Chrome pour ce site.' : 'Active les notifications pour recevoir tes rappels.') : 'Ce navigateur ne gère pas les notifications.'}</p>
      ${'Notification' in window && Notification.permission === 'default' ? `<button class="btn" data-act="notif">Activer les notifications</button>` : ''}
      <button class="btn ghost" data-act="icsall" style="margin-top:8px">${svg(UI.dl)}Exporter tout vers le calendrier (.ics)</button>
    </div>
    <div class="set"><h3>Catégories</h3><div id="catList">${catRows()}</div>
      <button class="btn ghost" data-act="addcat">${svg(UI.plus)}Ajouter une catégorie</button></div>
    <div class="set"><h3>Affichage</h3>
      <div class="seg" data-set="theme">${[['auto','Automatique'],['light','Clair'],['dark','Sombre']].map(([v,l]) => `<button data-v="${v}" class="${S.settings.theme===v?'on':''}">${l}</button>`).join('')}</div>
      <div class="seg" style="margin-top:10px"><button data-act="arch-toggle" class="${S.settings.showArch?'on':''}">Afficher les archivés (${evs().filter(e=>e.archived).length})</button></div>
    </div>
    <div class="set"><h3>Sauvegarde</h3><p>Un fichier avec tous tes compteurs, à garder au chaud ou à réimporter sur un autre téléphone.</p>
      <div class="acts" style="margin-top:0"><button class="btn ghost" data-act="export">Exporter</button><button class="btn ghost" data-act="import">Importer</button></div></div>
    <p class="note">Compteur · fonctionne hors-ligne · installe-le via le menu ⋮ de Chrome → « Ajouter à l'écran d'accueil »</p>`);
}
function catRows() {
  return cats().map(c => `<div class="catrow" data-cid="${esc(c.id)}"><input type="color" value="${esc(c.color)}" aria-label="Couleur"><input class="in" value="${esc(c.name)}" maxlength="30" aria-label="Nom"><button class="ib" data-act="delcat" aria-label="Supprimer la catégorie">${svg(UI.trash)}</button></div>`).join('') || '<p>Aucune catégorie.</p>';
}

/* ---------- actions ---------- */
let undo = null;
function act(a, id, el) {
  const e = S.events[id];
  switch (a) {
    case 'new': return edit();
    case 'close': return closeSheet();
    case 'edit': return edit(id);
    case 'fs-': case 'fs+': { const k = Math.min(4, Math.max(1, (S.settings.k || 4) + (a === 'fs+' ? .5 : -.5))); S.settings.k = k; persist(); render(); return toast(`Taille du texte : ×${String(k).replace('.', ',')}`); }
    case 'view': S.settings.view = S.settings.view === 'list' ? 'cards' : 'list'; persist(); return render();
    case 'pin': e.pinned = !e.pinned; touch('e', e); return detail(id);
    case 'arch': e.archived = !e.archived; touch('e', e); closeSheet(); return toast(e.archived ? 'Archivé' : 'Sorti des archives');
    case 'dup': { const n = {...structuredClone(e), id:uid(), title:e.title + ' (copie)', created:Date.now(), pinned:false}; S.events[n.id] = n; touch('e', n); return edit(n.id); }
    case 'del': { const before = structuredClone(e); e.deleted = true; touch('e', e); closeSheet(); undo = () => { S.events[id] = {...before}; touch('e', S.events[id]); }; return toast('Événement supprimé', true); }
    case 'ics': return download(`${slug(e.title)}.ics`, ics([e]), 'text/calendar');
    case 'icsall': return download('compteur.ics', ics(evs().filter(x => !x.archived)), 'text/calendar');
    case 'share': {
      const I = info(e), L = countLabel(e, I), txt = `${e.title} : ${L.text} (${fmtLong.format(I.occ)})`;
      if (navigator.share) navigator.share({title:e.title, text:txt}).catch(()=>{});
      else navigator.clipboard?.writeText(txt).then(() => toast('Texte copié'));
      return;
    }
    case 'photo': $('#fileIn').accept = 'image/*'; $('#fileIn').dataset.mode = 'photo'; return $('#fileIn').click();
    case 'nophoto': draft.photo = ''; $('#pv').style.backgroundImage = ''; $('#noPh').hidden = true; return;
    case 'demo': return demo();
    case 'login': return login();
    case 'logout': S.settings.gh = null; S.settings.account = null; syncErr = ''; persist(); settings(); return render();
    case 'syncnow': return sync(true);
    case 'notif': return askNotif();
    case 'addcat': { const c = {id:uid(), name:'Nouvelle catégorie', color:COLORS[cats().length % COLORS.length], order:cats().length}; S.cats[c.id] = c; touch('c', c); $('#catList').innerHTML = catRows(); const ins = document.querySelectorAll('#catList .in'); ins[ins.length-1]?.select(); return; }
    case 'delcat': {
      const cid = el.closest('.catrow').dataset.cid, n = evs().filter(x => x.cat === cid).length;
      S.cats[cid].deleted = true; touch('c', S.cats[cid]);
      evs().filter(x => x.cat === cid).forEach(x => { x.cat = ''; touch('e', x); });
      if (S.settings.cat === cid) S.settings.cat = 'all';
      $('#catList').innerHTML = catRows(); render();
      return toast(n ? `Catégorie supprimée, ${plural(n,'événement')} sans catégorie` : 'Catégorie supprimée');
    }
    case 'arch-toggle': S.settings.showArch = !S.settings.showArch; persist(); render(); return settings();
    case 'export': return download(`compteur-sauvegarde-${ymd(new Date())}.json`, JSON.stringify({app:'compteur', v:1, events:S.events, cats:S.cats}, null, 1), 'application/json');
    case 'import': $('#fileIn').accept = '.json,application/json'; $('#fileIn').dataset.mode = 'import'; return $('#fileIn').click();
  }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act],[data-id],[data-cat],[data-q],[data-r],[data-c],[data-ic],.seg[data-k] button,.seg[data-set] button');
  if (!b) return;
  if (b.dataset.act) return act(b.dataset.act, b.dataset.id, b);
  if (b.classList.contains('card')) return detail(b.dataset.id);
  if (b.dataset.cat) { if (b.dataset.cat === '__manage') return settings(); S.settings.cat = b.dataset.cat; persist(); return render(); }
  if (b.dataset.q !== undefined) { $('#fDate').value = ymd(new Date(today().getTime() + (+b.dataset.q)*DAY + 3600e3)); return; }
  if (b.dataset.r !== undefined) { const v = +b.dataset.r, i = draft.reminders.indexOf(v); i < 0 ? draft.reminders.push(v) : draft.reminders.splice(i,1); b.classList.toggle('on'); return; }
  if (b.dataset.c !== undefined && b.closest('#sw')) { draft.color = b.dataset.c; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.dataset.ic) { draft.icon = b.dataset.ic; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
  const seg = b.closest('.seg');
  if (seg?.dataset.k) { draft[seg.dataset.k] = b.dataset.v; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (seg?.dataset.set) { S.settings[seg.dataset.set] = b.dataset.v; persist(); render(); seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
});
document.addEventListener('submit', ev => { if (ev.target.id === 'evForm') { ev.preventDefault(); saveDraft(); } });
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'sortSel') { S.settings.sort = t.value; persist(); render(); }
  if (t.id === 'fCat') { $('#fNewCat').style.display = t.value === '__new' ? 'block' : 'none'; if (t.value === '__new') $('#fNewCat').focus(); }
  const row = t.closest?.('.catrow');
  if (row) { const c = S.cats[row.dataset.cid]; if (t.type === 'color') c.color = t.value; else c.name = t.value.trim() || c.name; touch('c', c); }
  if (t.id === 'fileIn' && t.files[0]) { const f = t.files[0]; t.value = ''; t.dataset.mode === 'photo' ? readPhoto(f) : importFile(f); }
});
$('#addBtn').onclick = () => edit();
$('#menuBtn').onclick = settings;
$('#syncBtn').onclick = () => S.settings.gh ? sync(true) : settings();
$('#searchBtn').onclick = () => { const s = $('#searchBox'); s.classList.toggle('open'); if (s.classList.contains('open')) $('#q').focus(); else { $('#q').value = ''; render(); } };
$('#q').addEventListener('input', render);

/* ---------- utilitaires ---------- */
let toastT;
function toast(msg, withUndo) {
  $('#toastTxt').textContent = msg; $('#toastBtn').hidden = !withUndo; $('#toast').classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').classList.remove('show'); undo = null; }, withUndo ? 6000 : 2600);
}
$('#toastBtn').onclick = () => { undo?.(); undo = null; $('#toast').classList.remove('show'); toast('Restauré'); };
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase() || 'evenement';
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const a = Object.assign(document.createElement('a'), {href:url, download:name}); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function readPhoto(f) {
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 720 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width*k); cv.height = Math.round(img.height*k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    draft.photo = cv.toDataURL('image/jpeg', .72); URL.revokeObjectURL(url);
    $('#pv').style.backgroundImage = `url('${draft.photo}')`; $('#noPh').hidden = false;
  };
  img.onerror = () => toast("Cette image n'a pas pu être lue");
  img.src = url;
}
async function importFile(f) {
  try {
    const d = JSON.parse(await f.text()); if (!d.events) throw 0;
    let n = 0;
    for (const [id, e] of Object.entries(d.events)) { if (!S.events[id] || (e.updated||0) > (S.events[id].updated||0)) { S.events[id] = e; dirty.add('e:' + id); n++; } }
    for (const [id, c] of Object.entries(d.cats || {})) { if (!S.cats[id]) { S.cats[id] = c; dirty.add('c:' + id); } }
    persist(); render(); queueSync(); toast(`${plural(n,'événement')} importé${n>1?'s':''}`);
  } catch { toast("Ce fichier n'est pas une sauvegarde de Compteur"); }
}
function demo() {
  const y = today().getFullYear(), now = Date.now();
  const add = o => { const e = {id:uid(), time:'', color:'', format:'days', reminders:[], remTime:'09:00', note:'', photo:'', pinned:false, archived:false, created:now - 40*DAY, repeat:'none', ...o}; S.events[e.id] = e; e.updated = now; dirty.add('e:' + e.id); };
  add({title:`Nouvel an ${y+1}`, date:`${y+1}-01-01`, cat:'c4', icon:'star', pinned:true, reminders:[1,7]});
  add({title:'Anniversaire (exemple)', date:`${y-30}-${pad(today().getMonth()+2 > 12 ? 1 : today().getMonth()+2)}-14`, cat:'c3', icon:'cake', repeat:'yearly', reminders:[0,7]});
  add({title:'Rendu de dossier (exemple)', date:ymd(new Date(now + 12*DAY)), cat:'c1', icon:'work', reminders:[1,3]});
  add({title:'Vacances (exemple)', date:ymd(new Date(now + 95*DAY)), cat:'c0', icon:'plane', format:'weeks'});
  add({title:'Ouverture du cabinet (exemple)', date:'2023-09-01', cat:'c1', icon:'home', format:'ymd'});
  persist(); render(); queueSync(); toast('Exemples ajoutés : modifie-les ou supprime-les');
}

/* ---------- calendrier ---------- */
const icsD = d => `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
const icsT = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function ics(list) {
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Compteur//FR','CALSCALE:GREGORIAN'];
  const stamp = new Date().toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
  for (const e of list) {
    const b = parseD(e.date), [rh, rm] = (e.remTime || '09:00').split(':').map(Number);
    L.push('BEGIN:VEVENT', `UID:${e.id}@compteur`, `DTSTAMP:${stamp}`, `SUMMARY:${icsT(e.title)}`);
    if (e.time) { const [h,m] = e.time.split(':'); L.push(`DTSTART:${icsD(b)}T${h}${m}00`, `DURATION:PT1H`); }
    else { const n = new Date(b); n.setDate(n.getDate()+1); L.push(`DTSTART;VALUE=DATE:${icsD(b)}`, `DTEND;VALUE=DATE:${icsD(n)}`); }
    if (e.repeat && e.repeat !== 'none') L.push(`RRULE:FREQ=${{yearly:'YEARLY',monthly:'MONTHLY',weekly:'WEEKLY'}[e.repeat]}`);
    if (e.note) L.push(`DESCRIPTION:${icsT(e.note)}`);
    for (const d of e.reminders || []) {
      const startMin = e.time ? (+e.time.split(':')[0])*60 + (+e.time.split(':')[1]) : 0;
      const off = d*1440 + startMin - (rh*60 + rm);
      L.push('BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${icsT(e.title)}`, off >= 0 ? `TRIGGER:-PT${off}M` : `TRIGGER:PT${-off}M`, 'END:VALARM');
    }
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
function gcalUrl(e) {
  const o = occAfter(e, today()); let dates;
  if (e.time) { const [h,m] = e.time.split(':'); const s = `${icsD(o)}T${h}${m}00`; const end = new Date(o); end.setHours(+h+1, +m); dates = `${s}/${icsD(end)}T${pad(end.getHours())}${pad(end.getMinutes())}00`; }
  else { const n = new Date(o); n.setDate(n.getDate()+1); dates = `${icsD(o)}/${icsD(n)}`; }
  const p = new URLSearchParams({action:'TEMPLATE', text:e.title, dates, details:(e.note ? e.note + '\n\n' : '') + 'Ajouté depuis Compteur'});
  if (e.repeat && e.repeat !== 'none') p.set('recur', 'RRULE:FREQ=' + {yearly:'YEARLY',monthly:'MONTHLY',weekly:'WEEKLY'}[e.repeat]);
  return 'https://calendar.google.com/calendar/render?' + p;
}

/* ---------- rappels & notifications ---------- */
function remindersOf(e, from) {
  const occ = occAfter(e, from), prev = occBefore(e, occ), [h, m] = (e.remTime || '09:00').split(':').map(Number), out = [];
  for (const o of [prev, occ]) { if (!o) continue; for (const d of e.reminders || []) { const at = new Date(o.getFullYear(), o.getMonth(), o.getDate() - d, h, m).getTime(); out.push({at, d, key:`${e.id}|${ymd(o)}|${d}`, occ:o}); } }
  return out;
}
let idb;
function db() { return idb ||= new Promise((res, rej) => { const r = indexedDB.open('compteur', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k) { const d = await db(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); }
async function idbSet(k, v) { const d = await db(); return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); }
function snapToIDB() { try { idbSet('snap', evs().filter(e => !e.archived && e.reminders?.length).map(({id,title,date,repeat,reminders,remTime}) => ({id,title,date,repeat,reminders,remTime}))).catch(()=>{}); } catch {} }
function remText(e, r) { const n = dd(today(), r.occ); return n > 1 ? `Dans ${n} jours` : n === 1 ? 'Demain' : n === 0 ? "C'est aujourd'hui" : 'Hier'; }
async function checkReminders() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const shown = (await idbGet('shown').catch(()=>null)) || {}, now = Date.now(); let changed = false;
  const reg = await navigator.serviceWorker?.ready.catch(()=>null);
  for (const e of evs().filter(x => !x.archived)) for (const r of remindersOf(e, today())) {
    if (r.at <= now && r.at > now - 2*DAY && !shown[r.key]) {
      shown[r.key] = now; changed = true;
      const opt = {body: `${remText(e, r)} · ${fmtLong.format(r.occ)}`, tag:r.key, icon:'icons/icon-192.png', badge:'icons/badge-96.png', data:{id:e.id}};
      reg ? reg.showNotification(e.title, opt) : new Notification(e.title, opt);
    }
  }
  for (const k in shown) if (shown[k] < now - 60*DAY) { delete shown[k]; changed = true; }
  if (changed) idbSet('shown', shown);
  try { const n = evs().filter(e => !e.archived && info(e).mode === 'today').length; n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.(); } catch {}
}
async function askNotif() {
  if (!('Notification' in window)) return toast('Notifications non disponibles ici');
  const p = await Notification.requestPermission();
  S.settings.notif = p === 'granted'; persist();
  if (p === 'granted') { toast('Notifications activées'); registerPeriodic(); checkReminders(); }
  else toast('Notifications refusées');
  if (dlg.open && body.querySelector('.set')) settings();
}
async function registerPeriodic() {
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!('periodicSync' in reg)) return;
    const st = await navigator.permissions.query({name:'periodic-background-sync'});
    if (st.state === 'granted') await reg.periodicSync.register('rappels', {minInterval: 6*3600e3});
  } catch {}
}

/* ---------- synchro (gist GitHub privé, sans service tiers ni quota) ---------- */
let syncing = false, syncErr = '', syncTimer;
const GH = 'https://api.github.com', DESC = 'Compteur – sauvegarde (ne pas supprimer)', MAIN = 'compteur.json';
const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Compteur%20(sauvegarde)';
const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };
class GhErr extends Error { constructor(status, msg) { super(msg); this.status = status; } }
async function gh(path, opt = {}, token = S.settings.gh?.token) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(GH + path, {...opt, cache:'no-store', signal:ctl.signal, headers:{Accept:'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28', Authorization:'Bearer ' + token, ...(opt.body ? {'Content-Type':'application/json'} : {})}});
    if (!r.ok) throw new GhErr(r.status, r.status === 401 ? 'jeton refusé ou expiré' : r.status === 403 || r.status === 429 ? 'GitHub demande de patienter' : r.status === 404 ? 'sauvegarde introuvable' : 'erreur GitHub ' + r.status);
    return r.status === 204 ? null : r.json();
  } catch (err) { if (err instanceof GhErr) throw err; throw new GhErr(0, 'réseau indisponible'); }
  finally { clearTimeout(t); }
}
async function fileText(f) {
  if (!f) return null;
  if (!f.truncated) return f.content;
  const r = await fetch(f.raw_url, {cache:'no-store'}); if (!r.ok) throw new GhErr(r.status, 'fichier illisible'); return r.text();
}
const backupAt = () => { try { return +localStorage.getItem('compteur.backup') || 0; } catch { return 0; } };
const lastChange = () => Math.max(0, ...Object.values(S.events).concat(Object.values(S.cats)).map(x => x.updated || 0));
function syncLabel(long) {
  if (!S.settings.gh) {
    const t = backupAt(), wait = lastChange() > t;
    if (!t) return long ? "Première sauvegarde à ta prochaine connexion à ta page admin." : 'Local';
    if (!long) return wait ? 'Sauvegarde en attente' : 'Sauvegardé';
    return `Dernière sauvegarde : ${fmtShort.format(t)} à ${pad(new Date(t).getHours())}:${pad(new Date(t).getMinutes())}.` + (wait ? ' Les derniers changements partiront à ta prochaine connexion admin.' : ' Tout est à jour.');
  }
  if (syncing) return 'Synchro…';
  if (!navigator.onLine) return dirty.size ? `Hors-ligne · ${dirty.size} en attente` : 'Hors-ligne';
  if (syncErr) return long ? 'Dernière synchro échouée : ' + syncErr : 'À réessayer';
  if (dirty.size) return `${dirty.size} en attente`;
  const t = S.settings.lastSync; if (!t) return 'Pas encore synchronisé';
  const m = Math.round((Date.now() - t) / 60000);
  return long ? `Synchronisé ${m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : 'le ' + fmtShort.format(t)}` : 'Synchronisé';
}
function syncUI() {
  const b = $('#syncBtn'); $('#syncTxt').textContent = syncLabel();
  b.className = 'sync' + (S.settings.gh ? (syncing ? ' on busy' : (!navigator.onLine || dirty.size || syncErr) ? ' wait' : ' on') : backupAt() ? (lastChange() > backupAt() ? ' wait' : ' on') : '');
  const si = $('#syncInfo'); if (si) si.textContent = syncLabel(true);
}
function queueSync() { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), 3000); }
async function login() {
  const inp = $('#ghTok'), token = (inp?.value || '').trim();
  if (!/^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/.test(token)) return toast('Colle le jeton GitHub (il commence par ghp_)');
  if (!navigator.onLine) return toast('Il faut du réseau pour cette première connexion');
  const btn = $('[data-act=login]'); if (btn) { btn.disabled = true; btn.textContent = 'Connexion…'; }
  try {
    const u = await gh('/user', {}, token);
    let gist = null;
    for (let page = 1; page <= 5 && !gist; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`, {}, token);
      gist = list.find(g => g.description === DESC && g.files?.[MAIN]); if (list.length < 100) break;
    }
    if (!gist) gist = await gh('/gists', {method:'POST', body:JSON.stringify({description:DESC, public:false, files:{[MAIN]:{content:JSON.stringify({app:'compteur', v:2, events:{}, cats:{}})}}})}, token);
    S.settings.gh = {token, gist:gist.id, login:u.login}; S.settings.account = u.login; syncErr = '';
    for (const id in S.events) dirty.add('e:' + id);
    for (const id in S.cats) dirty.add('c:' + id);
    persist(); await sync(true); settings(); toast('Sauvegarde GitHub activée');
  } catch (err) { toast(err.status === 401 ? 'Jeton refusé : vérifie que « gist » est coché' : 'Connexion impossible : ' + err.message); if (btn) { btn.disabled = false; btn.textContent = 'Connecter'; } }
}
async function sync(manual) {
  const G = S.settings.gh;
  if (!G || syncing) return;
  if (!navigator.onLine) { syncUI(); if (manual) toast('Pas de réseau : les changements partiront plus tard'); return; }
  syncing = true; syncErr = ''; syncUI();
  try {
    const gist = await gh('/gists/' + G.gist);
    let R = {events:{}, cats:{}};
    try { R = {...R, ...JSON.parse(await fileText(gist.files[MAIN]) || '{}')}; } catch {}
    R.events ||= {}; R.cats ||= {};
    let pulled = 0;
    for (const [id, r] of Object.entries(R.events)) {
      const loc = S.events[id];
      if (loc && (r.updated||0) <= (loc.updated||0)) continue;
      const {ph, ...obj} = r;
      if (ph) obj.photo = loc?.photo && hashStr(loc.photo) === ph ? loc.photo : (await fileText(gist.files['photo-' + id + '.txt'])) || '';
      else obj.photo = '';
      S.events[id] = obj; dirty.delete('e:' + id); pulled++;
    }
    for (const [id, r] of Object.entries(R.cats)) {
      const loc = S.cats[id];
      if (!loc || (r.updated||0) > (loc.updated||0)) { S.cats[id] = r; dirty.delete('c:' + id); pulled++; }
    }
    const outE = {}, files = {}; let changed = false;
    for (const [id, e] of Object.entries(S.events)) {
      const {photo, ...rest} = e, ph = photo ? hashStr(photo) : '', r = R.events[id];
      outE[id] = ph ? {...rest, ph} : rest;
      if (!r || (r.updated||0) < (e.updated||0)) changed = true;
      if ((r?.ph || '') !== ph) { changed = true; files['photo-' + id + '.txt'] = ph ? {content:photo} : (gist.files['photo-' + id + '.txt'] ? null : undefined); }
    }
    for (const [id, c] of Object.entries(S.cats)) { const r = R.cats[id]; if (!r || (r.updated||0) < (c.updated||0)) changed = true; }
    if (changed) {
      files[MAIN] = {content:JSON.stringify({app:'compteur', v:2, saved:Date.now(), events:outE, cats:S.cats})};
      for (const k in files) if (files[k] === undefined) delete files[k];
      await gh('/gists/' + G.gist, {method:'PATCH', body:JSON.stringify({files})});
    }
    dirty.clear(); S.settings.lastSync = Date.now(); persist(); render();
    if (manual) toast(pulled ? `Synchronisé · ${pulled} mise${pulled>1?'s':''} à jour reçue${pulled>1?'s':''}` : 'Tout est synchronisé');
  } catch (err) {
    syncErr = err.message || 'erreur';
    if (manual) toast('Synchro impossible : ' + syncErr);
  } finally { syncing = false; persist(); syncUI(); }
}
addEventListener('online', () => { syncUI(); sync(); });
addEventListener('offline', syncUI);
addEventListener('storage', ev => { if (ev.key === LS || ev.key === 'compteur.backup') { load(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); sync(); checkReminders(); } });
setInterval(() => { sync(); }, 10 * 60e3);
setInterval(checkReminders, 60e3);
let lastDay = ymd(new Date()); setInterval(() => { if (ymd(new Date()) !== lastDay) { lastDay = ymd(new Date()); render(); } }, 30e3);

/* ---------- démarrage ---------- */
load(); render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => { if (S.settings.notif) registerPeriodic(); }).catch(() => {});
navigator.serviceWorker?.addEventListener('message', m => { if (m.data?.open && S.events[m.data.open]) detail(m.data.open); });
const params = new URLSearchParams(location.search);
if (params.has('new')) setTimeout(() => edit(), 200);
if (params.get('e') && S.events[params.get('e')]) setTimeout(() => detail(params.get('e')), 200);
if (params.toString()) history.replaceState(null, '', location.pathname);
snapToIDB(); checkReminders();
if (S.settings.gh && navigator.onLine) sync();
}
