/* /manage/links.js — AB, « Publier › Liens »: the cards of the page Read › Links.
 *
 * Data: build/data/links.json, a list (first = first on the page) of
 *   { id, url, host, title, text, image, cat }     image: '' = empty card in the style of the site
 * Categories: build/data/link-cats.json, { slug, en, fr, ar } or { slug, name } (made or renamed here).
 * Every link has one. On the page: one card per category, the one with the newest link first;
 * each opens its own page, /read/links/#c-<slug>, a section of the same file (.lk-sec in assets/style.css).
 * One action = one commit: links.json, link-cats.json, read/links/index.html (between <!--links--> and
 * <!--/links-->) and the pictures. block() writes the same markup as links_block() in
 * build/build.py: keep them in step.
 *
 * Picture of a card: a screenshot of the site, turned on the phone into a single green ink
 * on a transparent background. Screenshots come from free services without key nor account:
 * Microlink (also gives title and description), then thum.io. Or an image of Karim's, or nothing.
 */
(function () {
  'use strict';
  var PAGE = 'read/links/index.html', DATA = 'build/data/links.json', CDATA = 'build/data/link-cats.json', HUB = 'read', SLUG = 'links';
  var OPEN = '<!--links-->', CLOSE = '<!--/links-->', INK = [31, 92, 57], W = 800, H = 500;
  function esc(s) { return window.KBKPure.esc(s == null ? '' : s); }

  // ---------- same markup as links_block() in build/build.py ----------
  function card(l) {
    var pic = l.image ? '<span class="lk-pic"><img src="' + esc(l.image) + '" alt="" loading="lazy" width="800" height="500"></span><b dir="auto">' + esc(l.title) + '</b>'
      : '<span class="lk-pic lk-no"><b dir="auto">' + esc(l.title) + '</b></span>';
    return '<a class="lk" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + pic +
      (l.text ? '<span class="lk-txt" dir="auto">' + esc(l.text) + '</span>' : '') + '<small translate="no">' + esc(l.host) + ' ↗</small></a>';
  }
  // [{ c: category, items: [links] }], empty ones left out, newest link first
  function groups(list, cats) {
    function catOf(l) { return cats.some(function (c) { return c.slug === l.cat; }) ? l.cat : 'misc'; }
    return cats.map(function (c) {
      var items = list.filter(function (l) { return catOf(l) === c.slug; });
      return { c: c, items: items, last: items.reduce(function (m, l) { return l.id > m ? l.id : m; }, '') };
    }).filter(function (g) { return g.items.length; }).sort(function (a, b) { return a.last < b.last ? 1 : a.last > b.last ? -1 : 0; });
  }
  function tr(en, fr, ar) { return ' translate="no" data-t-en="' + esc(en) + '" data-t-fr="' + esc(fr) + '" data-t-ar="' + esc(ar) + '" lang="en">' + esc(en); }
  function nameOf(c) { return c.en ? tr(c.en, c.fr, c.ar) : ' dir="auto">' + esc(c.name); }
  function tile(g) {
    var n = g.items.length, l = g.items.filter(function (x) { return x.id === g.last; })[0];
    return '<a class="theme" href="#c-' + g.c.slug + '">' + (l.image ? '<img src="' + esc(l.image) + '" alt="" loading="lazy">' : '<span class="cover-empty" translate="no">' + esc(l.host) + '</span>') +
      '<h3' + nameOf(g.c) + '</h3><small' + (n === 1 ? tr('1 link', '1 lien', 'رابط واحد') : tr(n + ' links', n + ' liens', 'عدد الروابط: ' + n)) + '</small></a>';
  }
  function section(g) {
    return '<section class="lk-sec" id="c-' + g.c.slug + '"><p class="lk-back"><a href="#"' + tr('← Links', '← Liens', '← روابط') + '</a></p>' +
      '<h2' + nameOf(g.c) + '</h2><div class="lks">' + g.items.map(card).join('') + '</div></section>';
  }
  function block(list, cats) {
    var gs = groups(list, cats);
    return OPEN + (gs.length ? '<div class="themes">' + gs.map(tile).join('') + '</div>' + gs.map(section).join('') : '') + CLOSE;
  }
  // both files as they are at one commit
  function readAll(ref) {
    return Promise.all([DATA, CDATA].map(function (p) {
      return window.KBK.readText(p, ref).then(JSON.parse, function (e) { if (e.status === 404) return []; throw e; });
    })).then(function (t) {
      if (!t[1].some(function (c) { return c.slug === 'misc'; })) t[1].push({ slug: 'misc', en: 'Misc', fr: 'Divers', ar: 'متفرقات' });
      return { links: t[0], cats: t[1] };
    });
  }
  function put(html, list, cats) {
    var a = html.indexOf(OPEN), b = html.indexOf(CLOSE);
    if (a < 0 || b < a) { var e = new Error('La page Links n’existe plus sur le site.'); e.own = true; throw e; }
    return html.slice(0, a) + block(list, cats) + html.slice(b + CLOSE.length);
  }
  function isPage(hub, slug) { return hub === HUB && slug === SLUG; }

  // ---------- addresses ----------
  function clean(u) {
    u = String(u).trim().replace(/[),.;»"'>\]]+$/, '');
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { var x = new URL(u); return /^https?:$/.test(x.protocol) && /\.[a-z0-9-]{2,}$/i.test(x.hostname) ? x.href : ''; } catch (e) { return ''; }
  }
  function urlsIn(text) {
    var out = [];
    (String(text).match(/https?:\/\/[^\s<>"]+|(?:^|\s)(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"]*)?(?=\s|$)/gim) || []).forEach(function (u) { u = clean(u); if (u && out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function host(u) { return new URL(u).hostname.replace(/^www\./, ''); }

  // ---------- the picture: one ink, transparent background ----------
  function mono(blob) {
    return window.KBK.loadBitmap(blob).then(function (bm) {
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d', { willReadFrequently: true }), s = Math.max(W / bm.width, H / bm.height);
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
      x.drawImage(bm, (W - bm.width * s) / 2, 0, bm.width * s, bm.height * s);   // top of the page, where its name is
      var im = x.getImageData(0, 0, W, H), p = im.data, n = W * H, hist = new Uint32Array(256), i, l;
      for (i = 0; i < n * 4; i += 4) { l = Math.round(.2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2]); p[i] = l; hist[l]++; }
      function pct(q) { var t = 0; for (var k = 0; k < 256; k++) { t += hist[k]; if (t >= n * q) return k; } return 255; }
      var lo = pct(.005), hi = pct(.995), dark = pct(.5) < 115;   // dark site: its light parts become the ink
      if (hi - lo < 25) throw new Error('blank');
      for (i = 0; i < n * 4; i += 4) {
        l = Math.max(0, Math.min(1, (p[i] - lo) / (hi - lo)));
        p[i] = INK[0]; p[i + 1] = INK[1]; p[i + 2] = INK[2];
        p[i + 3] = Math.round(Math.round((dark ? l : 1 - l) * 24) / 24 * 235);
      }
      x.putImageData(im, 0, 0);
      return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('image')); }, 'image/webp', .8); });
    });
  }
  function get(url, ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(url, { signal: ctl.signal, referrerPolicy: 'no-referrer' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return /json/.test(r.headers.get('content-type') || '') ? r.json() : r.blob();
    }).then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e; });
  }
  var ROBOT = /just a moment|attention required|access denied|security (check|verification)|are you (a )?(human|robot)|captcha|^(403|404|error)\b/i;
  // -> { title, text, blob }; what is missing stays empty
  function look(url, wantShot) {
    var out = {};
    return get('https://api.microlink.io/?url=' + encodeURIComponent(url) + (wantShot ? '&screenshot=true' : ''), 45000).then(function (j) {
      var d = j.data || {};
      if (ROBOT.test(d.title || '')) return;
      out.title = d.title || ''; out.text = d.description || '';
      if (wantShot && d.screenshot && d.screenshot.url) return get(d.screenshot.url, 30000).then(mono).then(function (b) { out.blob = b; });
    }).catch(function () {}).then(function () {
      if (!wantShot || out.blob) return;
      return get('https://image.thum.io/get/width/1000/crop/750/noanimate/' + url, 60000).then(mono).then(function (b) { out.blob = b; }).catch(function () {});
    }).then(function () { return out; });
  }

  window.KBKLinks = { block: block, readAll: readAll, isPage: isPage, urlsIn: urlsIn, mono: mono, open: open, add: add };

  // =====================================================================
  // The screen
  // =====================================================================
  var K, box, news = [], L = null, C = [], ren = null, edit = null, seq = 0, queue = Promise.resolve(), sure = null, RAW = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/main';
  function $(id) { return document.getElementById(id); }
  function say(kind, t, link) { K.msg('pubMsg', kind, t, link); }
  function s(n) { return n > 1 ? 's' : ''; }

  function open() {
    if (!box) init();
    if (!L) load();
    draw();
  }
  function load() {
    return readAll('main').then(function (v) { L = v.links; C = v.cats.concat(C.filter(function (c) { return c.fresh; })); draw(); }, function () {
      $('lkOn').innerHTML = '<p class="small">Impossible de lire les liens déjà en ligne. Vérifie ton réseau.</p><button type="button" class="btn2" data-l="reload">Réessayer</button>';
    });
  }
  function init() {
    K = window.KBK; box = $('modeLinks');
    box.innerHTML = '<div class="box"><div class="step"><span class="n">1</span><b>Colle tes liens</b></div>' +
      '<label for="lkIn">Un lien, ou plusieurs d’un coup</label><textarea id="lkIn" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://…"></textarea>' +
      '<button type="button" class="btn2" data-l="add">Ajouter à la liste</button></div>' +
      '<div id="lkNew"></div><div class="actionbar"><button type="button" class="btn" id="lkPub" data-l="pub"></button></div>' +
      '<div class="box"><p class="group">Déjà sur la page Links</p><div id="lkOn"><p class="small">Chargement…</p></div></div>' +
      '<div class="box"><p class="group">Catégories</p><p class="small">Une catégorie vide ne se voit pas sur le site. Pour en créer une : « ＋ Nouvelle » sur un lien.</p><div id="lkCats"></div></div>';
    box.addEventListener('click', click);
    box.addEventListener('input', typed);
    box.addEventListener('change', function (e) {
      var it = of(e.target); if (!it) return;
      if (e.target.type === 'radio' && e.target.hasAttribute('data-c')) { it.cat = e.target.value; it.adding = false; row(it).querySelector('.lkc').innerHTML = catHtml(it); keep(); return bar(); }
      if (e.target.type === 'radio') { it.mode = e.target.value; if (it.mode === 'shot' && !it.shot && it.st !== 'wait') shoot(it); else pic(it); keep(); }
      if (e.target.type === 'file' && e.target.files[0]) {
        var f = e.target.files[0]; e.target.value = '';
        mono(f).then(function (b) { it.mine = { blob: b, src: URL.createObjectURL(b) }; it.mode = 'mine'; pic(it); }, function () { say('err', 'Cette image n’a pas pu être utilisée (trop unie, ou illisible).'); });
      }
    });
    try { (JSON.parse(localStorage.getItem('kbk-draft-links')) || []).forEach(function (d) { push(d.url, d); }); } catch (e) {}
  }
  function all() { return edit ? news.concat(edit) : news; }
  function of(el) { var r = el.closest('[data-lk]'), k = r && r.getAttribute('data-lk'); return k ? all().filter(function (i) { return i.k === k; })[0] : null; }
  function keep() {   // draft kept on the phone, without the pictures
    try { localStorage.setItem('kbk-draft-links', JSON.stringify(news.map(function (i) { return { url: i.url, title: i.title, text: i.text, cat: cat(i.cat) && !cat(i.cat).fresh ? i.cat : '', mode: i.mode === 'none' ? 'none' : 'shot' }; }))); } catch (e) {}
  }
  function push(url, d) {
    d = d || {};
    var it = { k: 'k' + (++seq), url: url, title: d.title || '', text: d.text || '', cat: d.cat || '', mode: d.mode || 'shot' };
    news.push(it);
    if (it.mode === 'shot' || !it.title) shoot(it);
    return it;
  }
  // text: pasted, or shared from another app. Returns the number of links added.
  function add(text, title) {
    if (!box) init();
    var u = urlsIn(text), twice = 0;
    u = u.filter(function (x) { var no = news.concat(L || []).some(function (i) { return i.url === x; }); if (no) twice++; return !no; });
    u.forEach(function (x) { push(x, u.length === 1 && title ? { title: title } : null); });
    keep(); draw();
    if (twice) say('info', twice > 1 ? twice + ' liens y étaient déjà.' : 'Ce lien y est déjà.');
    else if (!u.length) say('err', 'Je ne vois pas de lien là-dedans. Colle une adresse comme https://exemple.com');
    return u.length;
  }
  // one at a time: the services are free, and phones prefer it
  function shoot(it) {
    var shot = it.mode === 'shot';
    it.st = 'wait'; pic(it);
    queue = queue.then(function () {
      if (all().indexOf(it) < 0) return;
      return look(it.url, shot && it.mode === 'shot').then(function (r) {
        it.st = '';
        if (r.title && !it.title.trim()) { it.title = r.title.slice(0, 90); fillIn(it, 'title'); }
        if (r.text && !it.text.trim() && !it.id) { it.text = r.text.length > 140 ? r.text.slice(0, 138).replace(/\s+\S*$/, '') + '…' : r.text; fillIn(it, 'text'); }
        if (!it.title.trim()) { it.title = host(it.url); fillIn(it, 'title'); }
        if (r.blob) it.shot = { blob: r.blob, src: URL.createObjectURL(r.blob) };
        else if (it.mode === 'shot' && !it.shot) { it.mode = 'none'; it.st = 'fail'; }
        pic(it); keep();
      });
    }).catch(function () { it.st = 'fail'; if (!it.shot) it.mode = 'none'; pic(it); });
  }
  function row(it) { return box && box.querySelector('[data-lk="' + it.k + '"]'); }
  function fillIn(it, f) { var r = row(it), e = r && r.querySelector('[data-f=' + f + ']'); if (e) e.value = it[f]; }
  function typed(e) {
    var f = e.target.getAttribute('data-f'), it = f && of(e.target); if (!it) return;
    it[f] = e.target.value; if (f === 'title') { var t = row(it).querySelector('.lkt'); if (t) t.textContent = it.title; }
    if (it !== edit) keep();
  }
  function now(it) { return it.mode === 'shot' ? it.shot : it.mode === 'mine' ? it.mine : null; }
  // the picture part of one row, without touching what is being typed
  function pic(it) {
    var r = row(it); if (!r) return bar();
    var p = now(it), wait = it.st === 'wait' && it.mode === 'shot';
    r.querySelector('.lkp').innerHTML = p ? '<img src="' + esc(p.src) + '" alt="">' : wait ? '<span class="lkw"><i></i>Capture en cours…</span>' : '<b class="lkt" dir="auto">' + esc(it.title || host(it.url)) + '</b>';
    r.querySelector('.lkp').classList.toggle('no', !p && !wait);
    Array.prototype.forEach.call(r.querySelectorAll('input[data-m]'), function (x) { x.checked = x.value === it.mode; });
    r.querySelector('.lkn').textContent = it.st === 'fail' ? 'Ce site n’a pas laissé faire la capture. La carte sera vide, ou choisis ta propre image.' : '';
    r.querySelector('[data-l=again]').classList.toggle('hidden', it.mode !== 'shot' || it.st === 'wait');
    bar();
  }
  function cat(slug) { return C.filter(function (c) { return c.slug === slug; })[0]; }
  function label(c) { return c.fr || c.name; }
  function catHtml(it) {
    if (it.adding) return '<input type="text" data-new maxlength="40" dir="auto" placeholder="Nom de la nouvelle catégorie"><div class="lkacts"><button type="button" class="btn2 sm" data-l="newok">Créer</button><button type="button" class="link" data-l="newno">Annuler</button></div>';
    return '<div class="cats">' + C.map(function (c) {
      return '<label><input type="radio" data-c name="c' + it.k + '" value="' + esc(c.slug) + '"' + (c.slug === it.cat ? ' checked' : '') + '><span>' + esc(label(c)) + '</span></label>';
    }).join('') + '<label class="addc" data-l="new"><span>＋ Nouvelle</span></label></div>';
  }
  function rowHtml(it) {
    function opt(v, t) { return '<label><input type="radio" data-m name="m' + it.k + '" value="' + v + '"><span>' + t + '</span></label>'; }
    return '<div class="box lkrow" data-lk="' + it.k + '"><div class="lkp"></div><p class="small bad lkn"></p>' +
      '<div class="cats">' + opt('shot', 'Capture du site') + (it.mine ? opt('mine', 'Mon image') : '') + opt('none', 'Carte vide') + '</div>' +
      '<div class="lkacts"><label class="link">Mettre mon image<input type="file" accept="image/*" class="hidden"></label><button type="button" class="link" data-l="again">Refaire la capture</button></div>' +
      (it.id ? '<label>Lien</label><input type="url" data-f="url" value="' + esc(it.url) + '">' : '<p class="addr">' + esc(it.url) + '</p>') +
      '<label>Titre</label><input type="text" data-f="title" dir="auto" maxlength="90" value="' + esc(it.title) + '">' +
      '<label>Petite phrase <span class="small">(facultatif)</span></label><textarea data-f="text" dir="auto" maxlength="200">' + esc(it.text) + '</textarea>' +
      '<label>Catégorie</label><div class="lkc">' + catHtml(it) + '</div>' +
      (it.id ? '<div class="lkacts"><button type="button" class="btn2" data-l="save">Enregistrer</button><button type="button" class="link" data-l="cancel">Annuler</button></div>'
        : '<button type="button" class="link lkrm" data-l="rm">Retirer de la liste</button>') + '</div>';
  }
  function bar() {
    var b = $('lkPub'); if (!b) return;
    var w = news.filter(function (i) { return i.st === 'wait' && i.mode === 'shot' && !i.shot; }).length, nc = news.filter(function (i) { return !cat(i.cat); }).length;
    b.disabled = !news.length || !!w || !!nc || K.isBusy();
    b.textContent = !news.length ? 'Colle d’abord un lien' : w ? 'Capture en cours (' + w + ')…' : nc ? 'Choisis une catégorie' + (news.length > 1 ? ' (' + nc + ' lien' + s(nc) + ')' : '') : 'Publier ' + (news.length > 1 ? 'les ' + news.length + ' liens' : 'le lien');
    b.parentNode.classList.toggle('hidden', !news.length);
  }
  function draw() { $('lkNew').innerHTML = news.map(rowHtml).join(''); news.forEach(pic); bar(); if (L) drawOn(); }
  function drawOn() {
    $('lkOn').innerHTML = !L.length ? '<p class="small">Aucun lien pour l’instant.</p>' : groups(L, C).map(function (g) { return '<p class="small"><b>' + esc(label(g.c)) + '</b> · ' + g.items.length + ' · <a href="/read/links/#c-' + g.c.slug + '" target="_blank" rel="noopener">voir la page</a></p><div class="mlist">' + g.items.map(function (l, gi) {
      var i = L.indexOf(l);
      if (edit && edit.id === l.id) return rowHtml(edit);
      return '<div class="row-item lkon" data-i="' + i + '">' + (l.image ? '<img src="' + esc(l.image) + '" data-raw="' + esc(RAW + l.image) + '" alt="" loading="lazy">' : '<span class="noimg"></span>') +
        '<span><b dir="auto">' + esc(l.title) + '</b><small>' + esc(l.host) + '</small></span>' +
        (sure === l.id ? '<div class="lkacts"><button type="button" class="btn2 red" data-l="del">Oui, supprimer</button><button type="button" class="link" data-l="nosure">Annuler</button></div>'
          : '<div class="lkacts"><button type="button" class="btn2 sm" data-l="up" aria-label="Monter"' + (gi ? '' : ' disabled') + '>↑</button><button type="button" class="btn2 sm" data-l="down" aria-label="Descendre"' + (gi < g.items.length - 1 ? '' : ' disabled') + '>↓</button>' +
            '<button type="button" class="btn2 sm" data-l="edit">Modifier</button><button type="button" class="btn2 sm red" data-l="ask">Supprimer</button></div>') + '</div>';
    }).join('') + '</div>'; }).join('');
    if (edit) pic(edit);
    drawCats();
  }
  function drawCats() {
    var gs = groups(L, C);
    $('lkCats').innerHTML = '<div class="mlist">' + C.filter(function (c) { return !c.fresh; }).map(function (c) {
      var g = gs.filter(function (x) { return x.c === c; })[0], n = g ? g.items.length : 0;
      if (ren === c.slug) return '<div class="row-item lkon" data-cat="' + esc(c.slug) + '"><input type="text" id="lkRen" maxlength="40" dir="auto" value="' + esc(label(c)) + '"><div class="lkacts"><button type="button" class="btn2 sm" data-l="cren">Enregistrer</button><button type="button" class="link" data-l="cno">Annuler</button></div></div>';
      return '<div class="lkcat" data-cat="' + esc(c.slug) + '"><span><b dir="auto">' + esc(label(c)) + '</b> <small>' + (n ? n + ' lien' + s(n) : 'vide') + '</small></span><span class="lkacts"><button type="button" class="btn2 sm" data-l="cask">Renommer</button>' +
        (n || c.slug === 'misc' ? '' : '<button type="button" class="btn2 sm red" data-l="cdel">Supprimer</button>') + '</span></div>';
    }).join('') + '</div>';
  }
  function same(a, b) { return K.slugify(a) === K.slugify(b) && a.trim().toLowerCase() === b.trim().toLowerCase(); }
  function named(name, not) { return C.filter(function (c) { return c.slug !== not && [c.fr, c.en, c.ar, c.name].some(function (n) { return n && same(n, name); }); })[0]; }
  // kept on the phone until a link that uses it is published
  function newCat(it, name) {
    name = name.trim().replace(/\s+/g, ' ');
    if (!name) return say('err', 'Écris le nom de la catégorie.');
    var c = named(name), base = K.slugify(name) || 'cat', slug = base, n = 2;
    if (!c) { while (cat(slug)) slug = base + '-' + n++; c = { slug: slug, name: name, fresh: true }; C.push(c); }
    it.cat = c.slug; it.adding = false; say(); draw();
  }

  function click(e) {
    var b = e.target.closest('[data-l]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-l'), it = of(b), r = b.closest('[data-i]'), l = r && L[+r.getAttribute('data-i')];
    if (K.isBusy()) return say('info', 'Attends la fin de l’envoi.');
    if (a === 'new' || a === 'newno') {
      e.preventDefault(); it.adding = a === 'new'; var z = row(it).querySelector('.lkc'); z.innerHTML = catHtml(it);
      if (it.adding) z.querySelector('[data-new]').focus();
      return;
    }
    if (a === 'newok') return newCat(it, row(it).querySelector('[data-new]').value);
    var cs = b.closest('[data-cat]'), slug = cs && cs.getAttribute('data-cat');
    if (a === 'cask' || a === 'cno') { ren = a === 'cask' ? slug : null; return drawCats(); }
    if (a === 'cren') {
      var nm = $('lkRen').value.trim().replace(/\s+/g, ' ');
      if (!nm) return say('err', 'Écris le nom de la catégorie.');
      if (named(nm, slug)) return say('err', 'Ce nom existe déjà.');
      if (nm === label(cat(slug))) { ren = null; return drawCats(); }
      return commit([], function (x) { return x; }, 'catégorie de liens renommée – ' + nm, 'Catégorie renommée.', function () { ren = null; }, function (cs) {
        return cs.map(function (c) { return c.slug === slug ? { slug: slug, name: nm } : c; });
      });
    }
    if (a === 'cdel') {
      return commit([], function (x) {
        if (x.some(function (l) { return l.cat === slug; })) { var er = new Error('Cette catégorie n’est pas vide : change d’abord la catégorie de ses liens.'); er.own = true; throw er; }
        return x;
      }, 'catégorie de liens supprimée – ' + label(cat(slug)), 'Catégorie supprimée.', null, function (cs) { return cs.filter(function (c) { return c.slug !== slug; }); });
    }
    if (a === 'add') { if (add($('lkIn').value)) $('lkIn').value = ''; return; }
    if (a === 'rm') { news.splice(news.indexOf(it), 1); keep(); return draw(); }
    if (a === 'again') { it.shot = null; return shoot(it); }
    if (a === 'reload') return load();
    if (a === 'ask' || a === 'nosure') { sure = a === 'ask' ? l.id : null; return drawOn(); }
    if (a === 'edit') {
      edit = { k: 'k' + (++seq), id: l.id, url: l.url, title: l.title, text: l.text || '', cat: cat(l.cat) ? l.cat : 'misc', mode: l.image ? 'shot' : 'none', shot: l.image ? { src: RAW + l.image, path: l.image } : null };
      return drawOn();
    }
    if (a === 'cancel') { edit = null; return drawOn(); }
    if (a === 'pub') return publish();
    if (a === 'save') return save();
    if (a === 'del') {
      return commit([], function (x) { return x.filter(function (y) { return y.id !== l.id; }); }, 'lien supprimé – ' + l.title, 'Lien supprimé.', function () { sure = null; });
    }
    if (a === 'up' || a === 'down') {
      return commit([], function (x) {
        // its neighbour in the same category
        var g = groups(x, C).filter(function (q) { return q.items.some(function (y) { return y.id === l.id; }); })[0]; if (!g) return x;
        var gi = g.items.map(function (y) { return y.id; }).indexOf(l.id), i = x.indexOf(g.items[gi]), j = x.indexOf(g.items[gi + (a === 'up' ? -1 : 1)]);
        if (j >= 0) { var t = x[i]; x[i] = x[j]; x[j] = t; }
        return x;
      }, 'ordre des liens', 'Ordre changé.');
    }
  }
  function stamp() {
    var d = new Date(), p = K.pad;
    return { dir: 'uploads/' + d.getFullYear() + '/' + p(d.getMonth() + 1) + '/', t: '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) };
  }
  // file of the picture of a link, added to files when it is a new one -> its address on the site
  function picFile(it, n, st, files) {
    var p = now(it);
    if (!p) return Promise.resolve('');
    if (p.path) return Promise.resolve(p.path);
    var path = st.dir + 'link-' + st.t + '-' + n + '-' + (K.slugify(host(it.url)) || 'site') + (p.blob.type === 'image/webp' ? '.webp' : '.png');
    return K.blobB64(p.blob).then(function (b) { files.push({ path: path, b64: b }); return '/' + path; });
  }
  function publish() {
    var list = news.slice(), files = [], st = stamp(), rows = [];
    if (!list.length) return;
    list.reduce(function (c, it, i) {
      return c.then(function () { return picFile(it, i + 1, st, files); }).then(function (src) {
        rows.push({ id: st.t + '-' + (i + 1), url: it.url, host: host(it.url), title: it.title.trim() || host(it.url), text: it.text.trim(), image: src, cat: it.cat });
      });
    }, Promise.resolve()).then(function () {
      return commit(files, function (x) { return rows.concat(x); }, 'liens – ' + (rows.length > 1 ? rows.length + ' liens' : rows[0].title),
        rows.length > 1 ? rows.length + ' liens publiés.' : 'Lien publié.', function () { news = []; keep(); });
    });
  }
  function save() {
    var it = edit, u = clean(it.url), files = [];
    if (!u) return say('err', 'Ce lien n’est pas une adresse valable.');
    if (it.st === 'wait' && it.mode === 'shot') return say('info', 'La capture arrive, attends un instant.');
    it.url = u;
    picFile(it, 1, stamp(), files).then(function (src) {
      return commit(files, function (x) {
        return x.map(function (y) { return y.id !== it.id ? y : { id: y.id, url: u, host: host(u), title: it.title.trim() || host(u), text: it.text.trim(), image: src, cat: it.cat }; });
      }, 'lien modifié – ' + it.title, 'Lien enregistré.', function () { edit = null; });
    });
  }

  // ---------- one action = one commit ----------
  // recat(cats): optional change to the categories
  function commit(files, change, message, done, after, recat) {
    var status = function (t) { say('info', t); }, blobs = [], list, cats;
    function file(p, c) { return { path: p, mode: '100644', type: 'blob', content: c }; }
    function attempt(tries) {
      var head, base;
      status('Envoi vers le site…');
      return K.gh('/git/ref/heads/main').then(function (r) { head = r.object.sha; return K.gh('/git/commits/' + head); }).then(function (c) {
        base = c.tree.sha;
        return Promise.all([readAll(head), K.readText(PAGE, head)]);
      }).then(function (t) {
        var was = t[0].links, pics = was.map(function (l) { return l.image; });
        list = change(was);
        cats = recat ? recat(t[0].cats) : t[0].cats;
        // new categories, and any that a link still needs
        C.forEach(function (c) {
          if (!cats.some(function (x) { return x.slug === c.slug; }) && c.fresh && list.some(function (l) { return l.cat === c.slug; })) cats.push({ slug: c.slug, name: c.name });
        });
        var gone = pics.filter(function (p) { return /^\/uploads\/.*\/link-/.test(p || '') && !list.some(function (l) { return l.image === p; }); });
        var tree = blobs.concat([file(DATA, JSON.stringify(list, null, 1) + '\n'), file(CDATA, JSON.stringify(cats, null, 1) + '\n'), file(PAGE, put(t[1], list, cats))]);
        return Promise.all(gone.map(function (p) {
          return K.gh('/contents/' + p.slice(1) + '?ref=' + head, null, 2).then(function () { tree.push({ path: p.slice(1), mode: '100644', type: 'blob', sha: null }); }, function () {});
        })).then(function () { return K.gh('/git/trees', { method: 'POST', body: { base_tree: base, tree: tree } }); });
      }).then(function (t) {
        return K.gh('/git/commits', { method: 'POST', body: { message: 'Admin: ' + message, tree: t.sha, parents: [head] } });
      }).then(function (c) { return K.moveRef(c.sha); }).catch(function (e) {
        if (e.status === 422 && tries > 0) return attempt(tries - 1);
        throw e;
      });
    }
    K.holdOn(); bar(); box.classList.add('lkbusy');
    return (files.length ? K.uploadBlobs(files, status) : Promise.resolve([])).then(function (b) { blobs = b; return attempt(2); }).then(function () {
      K.letGo(); box.classList.remove('lkbusy'); L = list; C = cats.concat(C.filter(function (c) { return c.fresh && !cats.some(function (x) { return x.slug === c.slug; }); })); if (after) after(); draw();
      say('ok', done + ' Visible sur le site d’ici 1 à 2 minutes.', '/read/links/');
    }, function (e) {
      K.letGo(); box.classList.remove('lkbusy'); bar();
      say('err', e.own ? e.message : K.failText(e, true));
    });
  }
})();
