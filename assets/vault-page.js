// The private page of a vault theme (see assets/vault.js). The page itself holds
// nothing: the encrypted pictures are fetched and opened here, in the visitor's
// browser, once the secret phrase is typed. Nothing opened is ever saved; the page
// closes itself when it is left for 5 minutes. No outside script runs here (see the
// Content-Security-Policy of the page), so site.js (translator…) is not loaded.
(function () {
  'use strict';
  var V = window.KBKVault, box = document.getElementById('vault');
  if (!box || !V) return;
  var SLUG = box.getAttribute('data-cat'), NAME = box.getAttribute('data-name');
  try { ['kbk-latest-' + SLUG, 'kbk-lock-' + SLUG].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}

  var mt = document.querySelector('.menu-toggle'), nav = document.querySelector('.nav');
  if (mt && nav) mt.addEventListener('click', function () { mt.setAttribute('aria-expanded', nav.classList.toggle('open') ? 'true' : 'false'); });

  var T = {
    en: ['Private page', 'Secret phrase', 'Open', 'Wrong phrase.', 'Opening…', 'Network problem, try again.', 'Nothing here yet.', 'Close the vault', 'Not open yet: its owner has to finish setting it up.'],
    fr: ['Page privée', 'Phrase secrète', 'Ouvrir', 'Ce n’est pas la bonne phrase.', 'Ouverture…', 'Problème de réseau, réessaie.', 'Rien ici pour l’instant.', 'Fermer le coffre', 'Pas encore ouvert : la mise en place n’est pas finie.'],
    ar: ['صفحة خاصة', 'العبارة السرية', 'افتح', 'العبارة غير صحيحة.', 'جارٍ الفتح…', 'مشكلة في الشبكة، حاول مرة أخرى.', 'لا شيء هنا بعد.', 'أغلق الخزنة', 'لم تُجهَّز بعد.']
  };
  var L = 'en'; try { L = localStorage.getItem('kbk-lang') || 'en'; } catch (e) {}
  var t = T[L] || T.en;

  function getJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw netErr(); return r.json(); }, function () { throw netErr(); }); }
  function getBytes(u) { return fetch(u).then(function (r) { if (!r.ok) throw netErr(); return r.arrayBuffer(); }, function () { throw netErr(); }); }
  function netErr() { var e = new Error('net'); e.net = true; return e; }

  var form = document.createElement('form');
  form.className = 'vgate';
  if (L === 'ar') form.dir = 'rtl';
  form.innerHTML = '<h2></h2><input type="text" name="username" autocomplete="username" hidden><input type="password" name="password" autocomplete="current-password" required><button type="submit"></button><div class="err" aria-live="polite"></div>';
  form.querySelector('h2').textContent = '🔒 ' + t[0];
  form.querySelector('[name=username]').value = NAME;
  var input = form.querySelector('[type=password]'), btn = form.querySelector('button'), err = form.querySelector('.err');
  input.placeholder = t[1]; input.setAttribute('aria-label', t[1]); btn.textContent = t[2];
  box.appendChild(form);

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var phrase = input.value, priv;
    btn.disabled = true; err.textContent = t[4];
    Promise.all([getJson('/build/data/categories.json'), getJson('/build/data/galleries.json')]).then(function (r) {
      var row = (r[0].caricatures || []).filter(function (x) { return x.slug === SLUG; })[0];
      if (!row || !V.is(row.lock)) { var e = new Error(); e.text = t[8]; throw e; }
      return V.open(row.lock, phrase).then(function (k) { priv = k; return ((r[1][SLUG] || {}).items || []).filter(function (it) { return it.m; }); });
    }).then(function (items) {
      return Promise.all(items.map(function (it) { return V.openMeta(priv, it).then(function (m) { return { src: it.src, meta: m }; }, function () { return null; }); }));
    }).then(function (list) {
      input.value = ''; form.remove();
      show(priv, list.filter(Boolean));
    }).catch(function (e) {
      btn.disabled = false;
      err.textContent = e.text || (e.net ? t[5] : t[3]);
      input.select();
    });
  });
  input.focus();

  function show(priv, list) {
    var urls = {};
    function pic(src) {   // → blob: address of the opened picture
      if (!urls[src]) {
        urls[src] = getBytes(src).then(function (b) { return V.unseal(priv, b, src); })
          .then(function (b) { return URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); });
        urls[src].catch(function () { delete urls[src]; });
      }
      return urls[src];
    }
    var out = document.createElement('p'), close = document.createElement('button');
    close.type = 'button'; close.className = 'btn outline'; close.textContent = '🔒 ' + t[7];
    close.addEventListener('click', function () { location.reload(); });
    if (!list.length) { var p = document.createElement('p'); p.className = 'noposts'; p.textContent = t[6]; box.appendChild(p); }
    var grid = document.createElement('div'); grid.className = 'grid';
    list.forEach(function (x, i) {
      var a = document.createElement('a'), im = document.createElement('img');
      a.href = '#'; im.alt = x.meta.alt || ''; im.width = im.height = 240;
      a.appendChild(im); grid.appendChild(a);
      pic(V.thumbOf(x.src)).then(function (u) { im.src = u; }, function () { im.alt = '⚠'; });
      a.addEventListener('click', function (e) { e.preventDefault(); lightbox(i); });
    });
    box.appendChild(grid); out.appendChild(close); out.className = 'vclose'; box.appendChild(out);
    strip(list, pic);

    // full screen
    var lb = document.createElement('div'), cur = 0;
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<span class="count"></span><figure><img alt=""><figcaption></figcaption></figure><button class="close" aria-label="Close">&times;</button><button class="prev" aria-label="Previous">&#8249;</button><button class="next" aria-label="Next">&#8250;</button>';
    document.body.appendChild(lb);
    var img = lb.querySelector('img');
    function go(i) {
      cur = (i + list.length) % list.length;
      var me = cur, x = list[cur];
      lb.querySelector('figcaption').textContent = x.meta.caption || '';
      lb.querySelector('.count').textContent = (cur + 1) + ' / ' + list.length;
      img.alt = x.meta.alt || '';
      pic(V.thumbOf(x.src)).then(function (u) { if (cur === me && !full) img.src = u; }, function () {});
      var full = false;
      pic(x.src).then(function (u) { full = true; if (cur === me) img.src = u; }, function () {});
      if (list.length > 1) pic(list[(cur + 1) % list.length].src).catch(function () {});
    }
    function lightbox(i) { go(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
    function shut() { lb.classList.remove('open'); document.body.style.overflow = ''; img.removeAttribute('src'); }
    lb.querySelector('.close').addEventListener('click', shut);
    lb.querySelector('.prev').addEventListener('click', function (e) { e.stopPropagation(); go(cur - 1); });
    lb.querySelector('.next').addEventListener('click', function (e) { e.stopPropagation(); go(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) shut(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') shut(); if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1);
    });
    var sx = null, sy = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1)); else if (dy > 90) shut();
    });

    // left for 5 minutes: closed again
    var left = 0;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { left = Date.now(); return; }
      if (left && Date.now() - left > 300000) location.reload();
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  }

  // same slow green strip as the home page (assets/latest.js)
  function strip(list, pic) {
    var sec = document.getElementById('latest');
    if (!sec || !list.length) return;
    var stage = sec.querySelector('.latest-stage');
    Promise.all(list.map(function (x) { return pic(V.thumbOf(x.src)).catch(function () { return null; }); })).then(function (us) {
      us = us.filter(Boolean); if (!us.length) return;
      var s = document.createElement('div'); s.className = 'latest-strip';
      var twice = us.length < 3 ? us.concat(us, us) : us;
      twice.concat(twice).forEach(function (u) { var i = document.createElement('img'); i.src = u; i.alt = ''; i.draggable = false; s.appendChild(i); });
      stage.innerHTML = ''; stage.appendChild(s);
      sec.hidden = false; sec.classList.add('ready', 'shown');
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var y = 0, last = 0;
      requestAnimationFrame(function step(ts) {
        y += stage.clientWidth / 6 * (last ? Math.min(ts - last, 100) : 0) / 1000; last = ts;
        var half = s.scrollHeight / 2; if (half && y >= half) y -= half;
        s.style.transform = 'translate3d(0,' + (-y).toFixed(2) + 'px,0)';
        requestAnimationFrame(step);
      });
    });
  }
})();
