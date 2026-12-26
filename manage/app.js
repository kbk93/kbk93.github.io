/* /manage/app.js — AB, the app: what is around the tools of /manage/.
 *
 *  Accueil     search in everything that is online, last posts, draft, state of the site
 *  « + »       what to publish
 *  Plus        design, files, history, settings, text size
 *  and also    Android's back button, « Partager › AB », shortcuts, installation,
 *              « En ligne ✓ » after each change, and the writing help.
 *
 * Nothing is stored on GitHub. The writing help uses OVHcloud AI Endpoints, free AIs open
 * without key nor account (same as assets/choice.js and assets/talk.js: 1000 characters at
 * most per request, 2 requests a minute per AI); the list of AIs is read live.
 */
(function () {
  'use strict';
  var K = window.KBK, P = window.KBKPure, M = window.KBKManage, St = window.KBKStudio;
  var RAW = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/main', REPO = 'https://api.github.com/repos/kbk93/kbk93.github.io';
  function $(id) { return document.getElementById(id); }
  function h(s) { return P.esc(s == null ? '' : s); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function plural(n, w) { return n.toLocaleString('fr-FR') + ' ' + w + (n > 1 ? 's' : ''); }
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
  var I = {
    image: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="m20.5 15.5-4.5-4.5-8.5 8.5"/>'),
    article: svg('<path d="M6 3.5h8.5L18.5 7.5V20.5H6z"/><path d="M14 3.5V8h4.500M9 12.5h6.500M9 16h6.5"/>'),
    video: svg('<rect x="3" y="5.5" width="18" height="13" rx="3.5"/><path d="m10.5 9.5 4.5 2.5-4.5 2.500z"/>'),
    daft: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 20h7"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>'),
    folder: svg('<path d="M3.5 18.5v-12h6l2 2.5h9v9.500z"/><path d="M12 11.5v4.500M9.750 13.750h4.5"/>'),
    design: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 7.5h5.500M12 12h8.500M12 16.5h5.5"/>'),
    files: svg('<path d="M3.5 18.5v-12h6l2 2.5h9v9.500z"/>'),
    hist: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.5-5.600L4.5 8.5"/><path d="M4.5 4.5v4h4M12 8v4.500l3 1.5"/>'),
    set: svg('<path d="M4 7.5h9M17.5 7.500H20M4 16.5h2.500M11 16.5h9"/><circle cx="15.250" cy="7.5" r="2.250"/><circle cx="8.750" cy="16.5" r="2.250"/>'),
    stats: svg('<path d="M5 19.5v-6M12 19.5v-14M19 19.5v-9.5"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    work: svg('<path d="M4 20.5V9l8-5 8 5v11.500z"/><path d="M9.5 20.5v-5h5v5"/>'),
    down: svg('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.500M5 19.5h14"/>'),
    out: svg('<path d="M10 4.500H5.5v15H10M14 8l4 4-4 4M18 12H9.5"/>'),
    find: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    text: svg('<path d="M4 18 8.5 6 13 18M5.5 14h6M15 18l2.750-7.500L20.5 18M16 15.5h3.5"/>')
  };

  // =====================================================================
  // Messages: float above the bar; a touch closes them
  // =====================================================================
  var fade = null;
  function message(box, kind) {
    clearTimeout(fade);
    var p = box.firstChild; if (!p) return;
    if (box.id !== 'appMsg') $('appMsg').innerHTML = '';   // one message at a time
    p.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    if (K && K.isBusy() && kind === 'info') p.classList.add('spin');
    p.addEventListener('click', function (e) { if (!e.target.closest('a') && !p.classList.contains('spin')) box.innerHTML = ''; });
    if (kind === 'ok' || (kind === 'info' && !p.classList.contains('spin') && !/hargement|ecture/.test(p.textContent))) {
      fade = setTimeout(function () { if (p.parentNode === box) box.innerHTML = ''; }, kind === 'ok' ? 9000 : 7000);
    }
  }
  function toast(kind, text) { K.msg('appMsg', kind, text); }

  // =====================================================================
  // Is it online? (GitHub's own list of site updates, public, read without the key)
  // =====================================================================
  var live = { sha: null, timer: null, n: 0, state: null };
  function lastRun() {
    return fetch(REPO + '/actions/runs?event=dynamic&per_page=5', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      return j.workflow_runs.filter(function (r) { return /pages-build-deployment/.test(r.path); })[0] || null;
    });
  }
  function chip(state, text) {
    live.state = state;
    var b = $('live'); b.className = 'live ' + (state && K.top() !== 'home' ? state : 'hidden'); b.textContent = text || '';
    if (K.top() === 'home') drawState();
  }
  function published(sha) {
    live.sha = sha; live.n = 0; clearTimeout(live.timer);
    if (K.top() !== 'man') M.stale();
    homeOld = true;
    chip('wait', 'En cours…');
    live.timer = setTimeout(follow, 20000);
  }
  function follow() {
    clearTimeout(live.timer);
    if (++live.n > 24) return chip('', '');
    lastRun().then(function (r) {
      // a later change may have replaced this one: the last update is the one that counts
      if (!r || (r.head_sha !== live.sha && live.n < 6) || r.status !== 'completed') return false;
      if (r.conclusion === 'success') { lastAt = r.updated_at; chip('on', 'En ligne'); if (!K.isBusy()) toast('ok', 'C’est en ligne ✓'); setTimeout(function () { if (live.state === 'on') chip('', ''); }, 12000); return true; }
      if (r.conclusion === 'failure') { chip('bad', 'Pas en ligne'); toast('err', 'GitHub n’a pas réussi à mettre le site à jour. Ton travail est bien enregistré : va dans Site › Reconstruire tout le site pour relancer.'); return true; }
      return false;
    }).catch(function () { return false; }).then(function (end) { if (!end) live.timer = setTimeout(follow, 12000); });
  }

  // =====================================================================
  // Accueil
  // =====================================================================
  var D = null, homeOld = true, lastAt = null, q = '';
  function ago(iso) {
    var s = (Date.now() - new Date(iso)) / 1000;
    if (s < 90) return 'à l’instant';
    if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min';
    if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
    var d = Math.round(s / 86400); return d === 1 ? 'hier' : 'il y a ' + d + ' jours';
  }
  function img(src) { return '<img src="' + h(src) + '" alt="" loading="lazy" data-raw="' + (src.charAt(0) === '/' ? h(RAW + src) : '') + '">'; }
  // a picture just published may not be on the site yet: then it is taken from GitHub
  document.addEventListener('error', function (e) {
    var t = e.target, r = t.getAttribute && t.getAttribute('data-raw');
    if (r) { t.removeAttribute('data-raw'); t.src = r; }
  }, true);
  function key(s) { return (String(s || '').replace(/\D/g, '') + '00000000000000').slice(0, 14); }
  // every item online, the same shape for the search and the last posts
  function all() {
    var out = [];
    Object.keys(D.galleries).forEach(function (g) {
      if (!/^insp-/.test(g) && !D.cats.caricatures.concat(D.cats.arts).some(function (c) { return c.slug === g; })) return;
      (D.galleries[g].items || []).forEach(function (it) {
        var m = /-(\d{8})-(\d{4,6})/.exec(it.src) || /\/(\d{4})\/(\d{2})\//.exec(it.src);
        out.push({ kind: 'image', id: it.src, gal: g, title: P.unesc(it.title || ''), sub: P.unesc(M.galName(g)), more: it.caption || '', at: key(m ? m[1] + m[2] : ''), img: P.thumb(it.src) });
      });
    });
    D.posts.forEach(function (p) {
      out.push({ kind: 'post', id: p.slug, title: p.title, sub: p.section === 'deen' ? 'و الحمد لله' : 'Article', more: p.excerpt || '', at: key(p.at || p.date),
        img: p.image ? (p.image.indexOf('/uploads/') === 0 ? P.thumb(p.image) : p.image + '?w=300') : '' });
    });
    D.videos.forEach(function (v) { out.push({ kind: 'video', id: v.id, title: v.title, sub: 'Vidéo', more: '', at: key(v.at || v.date), img: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg' }); });
    return out;
  }
  function flat(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').toLowerCase(); }
  function thumbTile(x) {
    return '<button type="button" class="last" data-k="' + x.kind + '" data-id="' + h(x.id) + '" data-g="' + h(x.gal || '') + '"><span class="ph">' + (x.img ? img(x.img) : I.article) + '</span>' +
      '<b dir="auto">' + h(x.title || x.sub) + '</b><small>' + h(x.title ? x.sub : 'Image') + '</small></button>';
  }
  function results() {
    var w = flat(q).split(/\s+/).filter(Boolean), hits = [];
    D.cats.pages.forEach(function (p) { hits.push({ kind: 'page', id: p.hub + '/' + p.slug, title: p.title, sub: 'Page', more: p.summary || '', at: '9', img: '' }); });
    [['caricatures', ''], ['arts', ''], ['inspirations', 'insp-']].forEach(function (g) {
      D.cats[g[0]].forEach(function (c) { hits.push({ kind: 'gal', id: g[1] + c.slug, title: P.unesc(M.galName(g[1] + c.slug)), sub: 'Catégorie · ' + plural((D.galleries[g[1] + c.slug] || { items: [] }).items.length, 'image'), more: '', at: '9', img: '' }); });
    });
    hits = hits.concat(all().sort(function (a, b) { return a.at < b.at ? 1 : -1; })).filter(function (x) {
      var t = flat(x.title + ' ' + x.sub + ' ' + x.more); return w.every(function (y) { return t.indexOf(y) >= 0; });
    });
    if (!hits.length) return '<p class="empty">Rien trouvé pour « ' + h(q) + ' ».</p>';
    return '<p class="count">' + plural(hits.length, 'résultat') + '</p><div class="mlist">' + hits.slice(0, 40).map(function (x) {
      return '<button type="button" class="row-item" data-k="' + x.kind + '" data-id="' + h(x.id) + '" data-g="' + h(x.gal || '') + '">' + (x.img ? img(x.img) : '<span class="noimg ico">' + (x.kind === 'gal' ? I.files : I.article) + '</span>') +
        '<span><b dir="auto">' + h(x.title || 'Sans titre') + '</b><small>' + h(x.sub) + '</small></span></button>';
    }).join('') + '</div>';
  }
  function drawState() {
    var b = $('hState'); if (!b) return;
    b.textContent = live.state === 'wait' ? 'Mise en ligne en cours…' : live.state === 'bad' ? 'La dernière mise en ligne a échoué' : lastAt ? 'À jour · ' + ago(lastAt) : 'benkhalifa.tn';
    b.className = 'state ' + (live.state || (lastAt ? 'on' : ''));
  }
  function drawHome() {
    var box = $('areaHome'), now = new Date();
    var draft = (ls('kbk-draft-aTitle') || '').trim() || (ls('kbk-draft-aBody') || '').trim().slice(0, 60);
    box.innerHTML = (canInstall() ? '<button type="button" class="install" data-x="install">' + I.down + '<span><b>Installer AB</b><small>Sur ton écran d’accueil, comme une vraie appli</small></span></button>' : '') +
      '<p id="hState" class="state"></p>' +
      '<label class="find">' + I.find + '<input type="search" id="hQ" placeholder="Chercher dans le site" autocomplete="off" value="' + h(q) + '" aria-label="Chercher dans le site"></label>' +
      '<div id="hRes"></div><div id="hMain">' +
      '<div class="quick">' + [['images', I.image, 'Image'], ['article', I.article, 'Article'], ['video', I.video, 'Vidéo'], ['daft', I.daft, 'Daft']].map(function (x) {
        return '<button type="button" data-pub="' + x[0] + '"><i>' + x[1] + '</i>' + x[2] + '</button>'; }).join('') + '</div>' +
      (draft ? '<button type="button" class="draft" data-pub="article"><span><small>Brouillon en cours</small><b dir="auto">' + h(draft) + '</b></span><em>Reprendre</em></button>' : '') +
      '<div id="hData">' + (D ? homeData() : '<div class="skel"></div>') + '</div></div>';
    $('mainTitle').textContent = (now.getHours() < 18 && now.getHours() > 4 ? 'Bonjour' : 'Bonsoir') + ' Karim';
    drawState(); find();
  }
  function homeData() {
    var last = all().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 14);
    function n(list, pre) { return list.reduce(function (a, c) { return a + ((D.galleries[(pre || '') + c.slug] || {}).items || []).length; }, 0); }
    var rows = [['images', I.image, 'Caricatures', n(D.cats.caricatures)], ['images', I.image, 'Arts', n(D.cats.arts)], ['images', I.image, 'Inspirations', n(D.cats.inspirations, 'insp-')],
      ['articles', I.article, 'Articles', D.posts.length], ['videos', I.video, 'Vidéos', D.videos.length]];
    return '<h3>Dernières publications</h3><div class="strip">' + last.map(thumbTile).join('') + '</div>' +
      '<h3>Ce qui est en ligne</h3><div class="list">' + rows.map(function (r) {
        return '<button type="button" data-man="' + r[0] + '">' + r[1] + '<span>' + r[2] + '</span><b>' + r[3].toLocaleString('fr-FR') + '</b></button>'; }).join('') + '</div>';
  }
  function find() {
    var on = !!q.trim();
    $('hMain').classList.toggle('hidden', on);
    $('hRes').innerHTML = !on ? '' : D ? results() : '<p class="empty">Chargement…</p>';
  }
  function refresh() {
    if (!homeOld && D) return;
    homeOld = false;
    M.data().then(function (d) {
      D = d; K.setGalleries(d.galleries);
      if (K.top() === 'home' && $('hData')) { $('hData').innerHTML = homeData(); find(); }
    }, function (e) {
      homeOld = true;
      if ($('hData') && !D) $('hData').innerHTML = '<div class="box"><p>' + h(e.status === 401 ? 'La clé GitHub n’est plus valide. Va dans Plus › Réglages pour en mettre une nouvelle.' : 'Impossible de charger ce qui est en ligne. Vérifie ton réseau.') + '</p><button type="button" class="btn2" data-x="retry">Réessayer</button></div>';
    });
  }
  function goItem(b) {
    var k = b.getAttribute('data-k'), id = b.getAttribute('data-id'), g = b.getAttribute('data-g');
    M.data().then(function () { K.setTop('man'); M.show(k, id, g); window.scrollTo(0, 0); });
  }

  // =====================================================================
  // Plus
  // =====================================================================
  function drawMore() {
    function row(attr, ic, name, sub) { return '<button type="button" ' + attr + '>' + ic + '<span>' + name + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>'; }
    function link(url, ic, name, sub) { return '<a href="' + url + '" target="_blank" rel="noopener">' + ic + '<span>' + name + '<small>' + sub + '</small></span></a>'; }
    $('areaMore').innerHTML = '<h3>Le site</h3><div class="list">' +
      row('data-go="design"', I.design, 'Design', 'Couleurs, polices, formes') + row('data-go="hist"', I.hist, 'Historique', 'Annuler un changement, revenir en arrière') +
      row('data-go="files"', I.files, 'Fichiers', 'Tout ce qui compose le site') + link('/stats/', I.stats, 'Statistiques', 'Visites et pages les plus vues') + '</div>' +
      '<h3>Mes autres applis</h3><div class="list">' + link('/kbk-affaires/', I.work, 'Affaires', 'Projets d’architecture') + link('/compteur/', I.clock, 'Compteur', 'Les jours qui comptent') + '</div>' +
      '<h3>L’appli</h3><div class="list">' +
      (standalone() ? '' : row('data-x="install"', I.down, 'Installer sur le téléphone')) +
      row('data-go="set"', I.set, 'Réglages', 'Mot de passe, clé GitHub') + row('data-x="logout"', I.out, 'Se déconnecter') + '</div>';
  }

  // =====================================================================
  // « + » and other sheets
  // =====================================================================
  var sheet = null;
  function openSheet(html, cls) {
    closeSheet(true);
    sheet = document.createElement('div'); sheet.className = 'sheetwrap ' + (cls || '');
    sheet.innerHTML = '<div class="veil" data-x="close"></div><div class="sheet" role="dialog" aria-modal="true"><button type="button" class="grab" data-x="close" aria-label="Fermer"></button>' + html + '</div>';
    document.body.appendChild(sheet); document.body.classList.add('noscroll');
    guardSync();
  }
  function closeSheet(quiet) {
    if (!sheet) return;
    if (ai.ctl) { ai.ctl.abort(); ai.ctl = null; }
    sheet.remove(); sheet = null; document.body.classList.remove('noscroll');
    if (!quiet) guardSync();
  }
  function plus() {
    openSheet('<h2>Publier</h2><div class="list">' + [['images', I.image, 'Des images', 'Caricatures, Arts, Inspirations'], ['daft', I.daft, 'Dans Daft', 'Directement, sans choisir'], ['article', I.article, 'Un article', 'Articles ou و الحمد لله'],
      ['video', I.video, 'Une vidéo', 'Avec son lien YouTube'], ['links', I.link, 'Des liens', 'En cartes, sur la page Links'], ['new', I.folder, 'Une catégorie ou une page', 'Nouvelle, à toi de la remplir']].map(function (x) {
      return '<button type="button" data-pub="' + x[0] + '">' + x[1] + '<span>' + x[2] + '<small>' + x[3] + '</small></span></button>'; }).join('') + '</div>');
  }
  function pub(m) {
    closeSheet();
    if (K.isBusy()) return toast('info', 'Une publication est en cours, attends qu’elle finisse.');
    K.setTop('pub'); K.setMode(m); var k = document.querySelector('.kind.on'); if (k) k.scrollIntoView({ inline: 'center', block: 'nearest' });
    window.scrollTo(0, 0);
  }

  // =====================================================================
  // Back: header arrow and Android's button do the same thing
  // =====================================================================
  var guard = false, skip = false, on = false;
  var PARENT = { design: 'more', files: 'more', hist: 'more', set: 'more' };
  function crumbUp() {
    var a = K.top() === 'man' ? $('areaMan') : $('areaStudio');
    if (a.classList.contains('hidden')) return null;
    var l = a.querySelectorAll('.crumbs button.link'); return l.length ? l[l.length - 1] : null;
  }
  function atRoot() { return !sheet && K.top() === 'home' && !q; }
  function back() {
    if (sheet) return closeSheet();
    if (K.isBusy()) return toast('info', 'Attends la fin de l’envoi.');
    var up = crumbUp();
    if (up) return up.click();
    if (K.top() === 'home') { q = ''; return drawHome(); }
    K.setTop(PARENT[K.top()] || 'home'); window.scrollTo(0, 0);
  }
  // One extra step in the history while there is somewhere to go back to in the app. Never two
  // moves at once: history.back() is slow, so everything waits for it and only the end state counts.
  var later = null;
  function guardSync() { clearTimeout(later); if (atRoot()) later = setTimeout(guardNow, 40); else guardNow(); }
  function guardNow() {
    if (!on || skip) return;
    if (!atRoot() && !guard) { guard = true; history.pushState({ ab: 1 }, ''); }
    else if (atRoot() && guard) { guard = false; skip = true; history.back(); }
  }
  window.addEventListener('popstate', function () {
    if (skip) { skip = false; return guardNow(); }
    if (!on || !guard) return;
    guard = false; back(); guardNow(); arrow();
  });
  function arrow() { $('backBtn').classList.toggle('hidden', /^(home|more)$/.test(K.top()) || (/^(man|site)$/.test(K.top()) && !crumbUp())); }
  $('backBtn').addEventListener('click', back);
  // the tools redraw themselves: the arrow follows
  ['manRoot', 'stRoot'].forEach(function (id) { new MutationObserver(arrow).observe($(id), { childList: true }); });
  function opened(t) {
    $('live').className = 'live ' + (live.state && t !== 'home' ? live.state : 'hidden');
    if (t === 'home') { drawHome(); refresh(); }
    if (t === 'more') drawMore();
    arrow(); guardSync();
  }

  // =====================================================================
  // Install, text size, offline
  // =====================================================================
  var prompter = null;
  function standalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function canInstall() { return !!prompter && !standalone(); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompter = e; if (on && K.top() === 'home' && !q) drawHome(); });
  window.addEventListener('appinstalled', function () { prompter = null; if (on && K.top() === 'home') drawHome(); });
  function install() {
    if (prompter) { var p = prompter; prompter = null; p.prompt(); return; }
    openSheet('<h2>Installer AB</h2><p class="sub">Dans Chrome, touche les trois points en haut à droite, puis « Ajouter à l’écran d’accueil », puis « Installer ».</p><p class="sub">Si AB est déjà sur ton écran d’accueil, tu n’as rien à faire.</p>');
  }
  function size(d) {
    var cur = parseFloat(getComputedStyle(document.documentElement).fontSize), n = Math.max(15, Math.min(24, Math.round(cur + d * 1.5)));
    document.documentElement.style.fontSize = n + 'px'; ls('ab-size', String(n));
  }
  function net() { $('offline').classList.toggle('hidden', navigator.onLine !== false); }
  window.addEventListener('online', function () { net(); if (on && K.top() === 'home') refresh(); }); window.addEventListener('offline', net); net();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/manage/sw.js', { scope: '/manage/' }).catch(function () {});

  // =====================================================================
  // Shortcuts and « Partager › AB »
  // =====================================================================
  function entry() {
    var go = new URLSearchParams(location.search).get('go');
    if (go) history.replaceState(null, '', '/manage/');
    if (go === 'man') return K.setTop('man');
    if (go === 'images' || go === 'article' || go === 'video' || go === 'links') return pub(go);
    if (go === 'shared' && window.caches) shared();
  }
  function shared() {
    caches.open('ab-share').then(function (c) {
      return c.match('/manage/shared/meta').then(function (r) { return r ? r.json() : null; }).then(function (m) {
        if (!m) return;
        var get = [];
        for (var i = 0; i < m.n; i++) get.push(c.match('/manage/shared/' + i).then(function (r) { return r.blob(); }));
        return Promise.all(get).then(function (blobs) {
          var text = [m.title, m.text, m.url].filter(Boolean).join('\n'), yt = /https?:\/\/(?:www\.|m\.)?(?:youtu\.be|youtube\.com)\/\S+/.exec(text);
          if (blobs.length) { pub('images'); K.addImages(blobs); toast('ok', plural(blobs.length, 'image') + ' reçue' + (blobs.length > 1 ? 's' : '') + '. Choisis où, puis publie.'); }
          else if (yt) { pub('video'); K.video(yt[0]); }
          // a web page shared from the browser: its address, with at most its title around it
          else if (window.KBKLinks && window.KBKLinks.urlsIn(text).length === 1 && (m.text || '').replace(/https?:\/\/\S+/g, '').trim().length < 160) {
            var first = window.KBKLinks.urlsIn(text)[0], name = (m.title || (m.text || '').replace(/https?:\/\/\S+/g, '')).replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
            pub('links'); if (window.KBKLinks.add(first, name.slice(0, 90))) toast('ok', 'Lien reçu. Vérifie la carte, puis publie.');
          }
          else if (text) {
            pub('article');
            var b = $('aBody'); b.value = (b.value.trim() ? b.value.trim() + '\n\n' : '') + (m.text || text); b.dispatchEvent(new Event('input'));
            toast('ok', 'Texte ajouté à ton article.');
          }
          return caches.delete('ab-share');
        });
      });
    }).catch(function () { toast('err', 'Ce partage n’a pas pu être lu. Réessaie.'); });
  }

  // =====================================================================
  // Writing help
  // =====================================================================
  var OVH = 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1', MAX = 960;
  var KNOWN = ['Mistral-Small-3.2-24B-Instruct-2506', 'Meta-Llama-3_3-70B-Instruct', 'gpt-oss-120b', 'Qwen3.8-27B', 'gemma-4-26b-a4b'];
  var BEST = [/llama-?3.?3.*70|llama-4/i, /gpt-oss-120/i, /mistral/i, /qwen/i, /gemma/i];
  var ai = { ctl: null, target: null, out: null, models: null, tab: 'write' };
  var LANGS = { en: ['English', 'English'], fr: ['Français', 'French'], ar: ['العربية', 'Modern Standard Arabic'] };
  var SIZES = { s: ['Court', 'about 300 words'], m: ['Moyen', 'about 600 words'], l: ['Long', 'about 1100 words'] };
  var FIX = { fix: ['Corriger les fautes', 'Correct spelling and grammar only. Change nothing else.'], nat: ['Rendre plus naturel', 'Rewrite so it sounds natural and personal, same meaning, same language.'],
    cut: ['Raccourcir', 'Make it about half as long, same meaning, same language.'], en: ['Traduire en anglais', 'Translate into English.'], fr: ['Traduire en français', 'Translate into French.'], ar: ['Traduire en arabe', 'Translate into Modern Standard Arabic.'] };
  var FIELDS = { article: ['aTitle', 'aExcerpt', 'aBody'], page: ['nName', 'nIntro', 'nBody'], edit: ['eTitle', 'eExc', 'eBody'], pgedit: ['pTitle', 'pSum', 'pBody'] };

  function models() {
    if (ai.models) return Promise.resolve(ai.models);
    return fetch(OVH + '/models', { signal: ai.ctl.signal }).then(function (r) { return r.json(); }).then(function (j) {
      return j.data.filter(function (m) { return !(m.max_completion_tokens <= 0); }).map(function (m) { return m.id; })
        .filter(function (x) { return !/guard|embed|bge|translat|summari|tts|whisper|ocr|coder|image|diffusion|vl-|-vl/i.test(x); });
    }).catch(function (e) { if (e.name === 'AbortError') throw e; return []; }).then(function (l) {
      function rank(x) { for (var i = 0; i < BEST.length; i++) if (BEST[i].test(x)) return i; return 99; }
      if (l.length) ai.models = l.sort(function (a, b) { return rank(a) - rank(b); });
      return l.length ? l : KNOWN;
    });
  }
  function clean(s) { return String(s || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^[\s\S]*<\/think>/, '').replace(/^```\w*\n|\n```$/g, '').replace(/\s+[—–]\s+/g, ', ').trim(); }
  function ask(system, user, tokens, parse, status) {
    var ctl = ai.ctl = new AbortController();
    return models().then(function (ids) {
      var i = 0;
      function next(effort) {
        if (ctl.signal.aborted) throw new DOMException('stop', 'AbortError');
        if (i >= ids.length) throw new Error('busy');
        var id = ids[i], one = new AbortController(), t = setTimeout(function () { one.abort(); }, 75000);
        ctl.signal.addEventListener('abort', function () { one.abort(); });
        if (i) status('Une IA est occupée, j’essaie la suivante…');
        var body = { model: id, temperature: 0.7, max_tokens: tokens, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
        if (effort) body.reasoning_effort = effort;
        return fetch(OVH + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: one.signal }).then(function (r) {
          if (!r.ok) { var e = new Error('ovh ' + r.status); e.status = r.status; throw e; }
          return r.json();
        }).then(function (j) {
          clearTimeout(t);
          var v = parse(clean(j.choices[0].message.content));
          if (!v) throw new Error('unusable');
          return v;
        }).catch(function (e) {
          clearTimeout(t);
          if (ctl.signal.aborted) throw new DOMException('stop', 'AbortError');
          if (effort && (e.status === 400 || e.status === 422)) return next('');   // this AI doesn't know the setting
          i++; return next(/gpt-oss|qwen3|deepseek|nemotron/i.test(ids[i] || '') ? 'low' : '');
        });
      }
      return next(/gpt-oss|qwen3|deepseek|nemotron/i.test(ids[0]) ? 'low' : '');
    });
  }
  // the passage to rework: what is selected, else the paragraph where the cursor is
  function passage(t) {
    var v = t.value, a = t.selectionStart || 0, b = t.selectionEnd || 0;
    if (a === b) { a = v.lastIndexOf('\n\n', Math.max(0, a - 1)); a = a < 0 ? 0 : a + 2; b = v.indexOf('\n\n', a); if (b < 0) b = v.length; }
    return { a: a, b: b, text: v.slice(a, b) };
  }
  function openAi(target) {
    var t = $(FIELDS[target][2]); if (!t) return;
    ai.target = target; ai.out = null; ai.pass = passage(t); ai.tab = t.value.trim() ? ai.tab : 'write';
    if (ai.lang == null || target === 'article') ai.lang = target === 'article' && document.querySelector('input[name=sec]:checked').value === 'deen' ? 'ar' : 'en';
    drawAi();
  }
  function opts(name, o, cur) { return '<div class="cats">' + Object.keys(o).map(function (k) { return '<label><input type="radio" name="' + name + '" value="' + k + '"' + (k === cur ? ' checked' : '') + '><span>' + o[k][0] + '</span></label>'; }).join('') + '</div>'; }
  function drawAi() {
    var w = ai.tab === 'write', p = ai.pass, body;
    if (w) body = '<label for="aiIdea">Ton idée</label><textarea id="aiIdea" dir="auto" maxlength="450" rows="4" placeholder="De quoi tu veux parler, ce que tu en penses, les points à dire…">' + h(ls('ab-idea') || '') + '</textarea>' +
      '<label class="sublabel">Langue</label>' + opts('aiL', LANGS, ai.lang) + '<label class="sublabel">Longueur</label>' + opts('aiS', SIZES, ai.size || 'm') +
      '<button type="button" class="btn" data-x="aiWrite">Écrire</button>';
    else if (!p.text.trim()) body = '<p class="sub">Sélectionne d’abord un passage dans ton texte, puis reviens ici.</p>';
    else if (p.text.length > 640) body = '<p class="sub">Ce passage est trop long (' + p.text.length + ' caractères, 640 au plus). Sélectionne une partie plus courte dans ton texte, puis reviens ici.</p>';
    else body = '<blockquote dir="auto" class="pass">' + h(p.text) + '</blockquote><div class="fixes">' + Object.keys(FIX).map(function (k) { return '<button type="button" class="btn2" data-fix="' + k + '">' + FIX[k][0] + '</button>'; }).join('') + '</div>';
    openSheet('<h2>M’aider à écrire</h2><div class="tabs"><button type="button" data-ait="write" class="' + (w ? 'on' : '') + '">Écrire un texte</button><button type="button" data-ait="fix" class="' + (w ? '' : 'on') + '">Retoucher un passage</button></div>' +
      '<div id="aiBox">' + body + '</div><p class="small" id="aiNote">Une IA gratuite écrit, sans compte. Relis toujours, elle peut se tromper, surtout sur les dates, les noms et les citations.</p>', 'tall');
  }
  function aiWait(text) { $('aiBox').innerHTML = '<div class="aiwait"><i></i><p id="aiSt">' + text + '</p><button type="button" class="link" data-x="aiStop">Arrêter</button></div>'; }
  function aiSt(t) { if ($('aiSt')) $('aiSt').textContent = t; }
  function aiFail(e) {
    if (e.name === 'AbortError' || !sheet) return;
    var keep = ai.tab; drawAi(); ai.tab = keep;
    $('aiNote').textContent = navigator.onLine === false ? 'Pas de réseau. Réessaie quand tu es connecté.' : 'Les IA gratuites sont toutes occupées. Réessaie dans une minute, ton idée est gardée.';
    $('aiNote').className = 'small bad';
  }
  function parseText(s) {
    var m = /^\W*TITLE\W*?:\s*\**\s*(.+)\n+\W*SUMMARY\W*?:\s*\**\s*(.+)\n([\s\S]+)$/i.exec(s);
    if (!m) return null;
    var body = m[3].replace(/^\s*(?:-{3,}|\**TEXT\**:?)\s*\n?/i, '').replace(/^#\s+/gm, '## ').replace(/^\*\s+/gm, '- ').trim();
    return body.length < 200 ? null : { title: m[1].replace(/^[#*"\s]+|[*"\s]+$/g, ''), sum: m[2].replace(/^[*\s]+|[*\s]+$/g, ''), body: body };
  }
  function aiWrite() {
    var idea = $('aiIdea').value.trim();
    if (!idea) return $('aiIdea').focus();
    ls('ab-idea', idea);
    ai.lang = sheet.querySelector('input[name=aiL]:checked').value; ai.size = sheet.querySelector('input[name=aiS]:checked').value;
    var sys = 'You write for a personal site, for Karim, an architect in Tunisia. Plain, warm, human voice: concrete examples, varied sentences, no cliches, no long dashes, no "not X but Y". ' +
      'Never invent facts, numbers, quotes, Quran verses or hadiths. Format, labels in English:\nTITLE: ...\nSUMMARY: one sentence\n(then the text; "## " before each heading)';
    var user = 'Write in ' + LANGS[ai.lang][1] + ', ' + SIZES[ai.size][1] + '. The idea:\n' + idea;
    aiWait('J’écris… compte une petite minute.');
    ask(sys, user.slice(0, MAX - sys.length), 5000, parseText, aiSt).then(function (v) {
      ai.ctl = null; if (!sheet) return;
      ai.out = v;
      $('aiBox').innerHTML = '<div class="preview out"><h1 dir="auto">' + h(v.title) + '</h1><p class="small" dir="auto">' + h(v.sum) + '</p>' + K.toHtml(v.body) + '</div>' +
        '<button type="button" class="btn" data-x="aiUse">Utiliser ce texte</button><div class="two"><button type="button" class="btn2" data-x="aiAgain">Un autre</button><button type="button" class="btn2" data-x="close">Laisser tomber</button></div>';
      if ($(FIELDS[ai.target][2]).value.trim()) { $('aiNote').textContent = 'Il s’ajoutera à la suite de ton texte actuel.'; }
    }).catch(aiFail);
  }
  function put(id, v) { var x = $(id); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); }
  function signed() {
    if (ai.target === 'article') { var r = document.querySelector('input[name=by][value=ai]'); r.checked = true; }
    if (ai.target === 'edit') { var b = document.querySelector('#manRoot [data-a=eby][data-v=ai]'); if (b) b.click(); }
  }
  function aiUse() {
    var f = FIELDS[ai.target], v = ai.out, t = $(f[2]), had = t.value.trim();
    if (!$(f[0]).value.trim()) put(f[0], v.title);
    if (!$(f[1]).value.trim()) put(f[1], v.sum);
    put(f[2], had ? had + '\n\n' + v.body : v.body);
    ls('ab-idea', ''); closeSheet(); signed();
    toast('ok', 'Texte ajouté. Relis-le et change ce que tu veux avant de publier.');
  }
  function aiFix(k) {
    var p = ai.pass;
    aiWait('Je retouche…');
    ask('You edit a text. Reply with the edited text only: no comment, no quotes. Keep the markup (##, >, -, **).', FIX[k][1] + '\n\n' + p.text, 3000, function (s) { return s || null; }, aiSt).then(function (v) {
      ai.ctl = null; if (!sheet) return;
      ai.out = v;
      $('aiBox').innerHTML = '<blockquote dir="auto" class="pass">' + h(v) + '</blockquote><button type="button" class="btn" data-x="aiPut">Remplacer dans mon texte</button><div class="two"><button type="button" class="btn2" data-ait="fix">Essayer autre chose</button><button type="button" class="btn2" data-x="close">Garder le mien</button></div>';
    }).catch(aiFail);
  }
  function aiPut() {
    var t = $(FIELDS[ai.target][2]), p = ai.pass;
    if (t.value.slice(p.a, p.b) !== p.text) return;
    put(t.id, t.value.slice(0, p.a) + ai.out + t.value.slice(p.b)); closeSheet();
    toast('ok', 'Passage remplacé.');
  }

  // =====================================================================
  // Touches
  // =====================================================================
  $('plusBtn').addEventListener('click', plus);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pub],[data-k],[data-man],[data-go],[data-x],[data-size],[data-ai],[data-ait],[data-fix]'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (g('data-pub')) return pub(g('data-pub'));
    if (g('data-k')) return goItem(b);
    if (g('data-man')) { K.setTop('man'); $('mt-' + g('data-man')).click(); return window.scrollTo(0, 0); }
    if (g('data-go')) { K.setTop(g('data-go')); return window.scrollTo(0, 0); }
    if (g('data-size')) return size(+g('data-size'));
    if (g('data-ai')) return openAi(g('data-ai'));
    if (g('data-ait')) { ai.tab = g('data-ait'); return drawAi(); }
    if (g('data-fix')) return aiFix(g('data-fix'));
    switch (g('data-x')) {
      case 'close': return closeSheet();
      case 'install': return install();
      case 'logout': if (K.isBusy()) return; on = false; D = null; homeOld = true; return K.logout();
      case 'retry': return refresh();
      case 'aiWrite': return aiWrite();
      case 'aiAgain': return drawAi();
      case 'aiUse': return aiUse();
      case 'aiPut': return aiPut();
      case 'aiStop': if (ai.ctl) ai.ctl.abort(); return drawAi();
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'hQ') { q = e.target.value; find(); guardSync(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet) closeSheet(); });

  window.KBKApp = {
    message: message, published: published, opened: opened,
    root: function (t) { if (t === 'man') M.root(); else if (St) St.root(t); if (t === 'home') q = ''; },
    start: function () {
      on = true; homeOld = true; refresh();
      lastRun().then(function (r) {
        if (!r || live.sha) return;
        if (r.status !== 'completed') { live.sha = r.head_sha; live.n = 0; chip('wait', 'En cours…'); live.timer = setTimeout(follow, 12000); }
        else { lastAt = r.updated_at; if (r.conclusion === 'failure') chip('bad', 'Pas en ligne'); drawState(); }
      }).catch(function () {});
      entry();
    }
  };
})();
