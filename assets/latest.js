// Home page: every image of the site, newest first, without any limit, in a 16:9
// frame, stacked one under the other and climbing slowly without ever stopping.
// Everything is in shades of green (an SVG duotone filter).
// Nothing in it can be clicked: no link, no button.
// The list is worked out in the visitor's browser from the site's own data files:
// all the galleries (Arts, Caricatures, Inspirations, Junk, Daft…), the covers of the
// articles and of و الحمد لله, the videos, the links, the free pages, and the videos
// of Lisicafé. Anything published from /manage/ shows up by itself, new categories
// included. Only a theme locked by a password stays out.
// Only a few images are on the page at any time (POOL): the next one is loaded just
// before it comes up, so the length of the list costs nothing.
// Nothing is stored, Claude is not involved.
// On a private theme's page (data-gallery="<slug>"), the same strip shows that
// theme's caricatures only, once the page has been unlocked.
(function () {
  var box = document.getElementById('latest');
  if (!box) return;
  if (document.documentElement.classList.contains('cat-locked')) {
    document.addEventListener('kbk-unlocked', start, { once: true });
  } else start();

  function start() {
  var ONLY = box.getAttribute('data-gallery') || '';
  var SPEED_S = 6, POOL = 6, SAVED = 12;
  var CACHE = ONLY ? 'kbk-latest-' + ONLY + '-2' : 'kbk-latest-home3';
  var LISI = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/lisicafe-feed/feed.json';
  try { ['kbk-latest', 'kbk-latest-home2'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}

  // An item: { k: key, t: date, src, alt, full: no thumbnail exists, zoom: crop the black bars }
  var list = [], next = 0, sign = '', built = false;
  var stage = box.querySelector('.latest-stage'), strip = null, pos = 0, last = 0, shown = false, running = false;

  // ---------- Dates: YYYYMMDDHHMMSS as a number ----------
  // Files sent from /manage/ carry their date in the name: name-YYYYMMDD-HHMMSS (or HHMM)
  function dateOf(src) {
    var m = /-(20\d{6})-(\d{6}|\d{4})(?!\d)/.exec(src || '');
    return m ? +(m[1] + (m[2] + '00').slice(0, 6)) : 0;
  }
  // "2026-12-28" or "2026-12-28T10:20:30": a day without a time counts as the end of that day
  function dateIso(s) {
    var d = String(s || '').replace(/[+Z].*$/, '').replace(/\D/g, '');
    return d.length < 8 ? 0 : +(d.length < 14 ? d.slice(0, 8) + '235959' : d.slice(0, 14));
  }
  function fileKey(src) {
    return (src.split('/').pop() || '').split('?')[0].replace(/\.[a-z0-9]+$/i, '');
  }

  function getJson(u) {
    var late = new Promise(function (ok) { setTimeout(function () { ok(null); }, 6000); });
    return Promise.race([late, fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })]);
  }
  // The picture of a free page is written in the page's own text
  function pageImages(pages) {
    return Promise.all((pages || []).map(function (p) {
      return fetch('/build/data/pages/' + p.slug + '.html', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })
        .then(function (h) {
          var im = new DOMParser().parseFromString(h, 'text/html').querySelector('img[src^="/uploads/"]');
          return im && { src: im.getAttribute('src'), alt: p.title, t: +p.added || 0, full: 1 };
        });
    }));
  }

  // Saved list from the last visit: the strip starts right away, no waiting
  try {
    var saved = JSON.parse(localStorage.getItem(CACHE) || 'null');
    if (saved && saved.length) use(saved);
  } catch (e) {}

  var D = '/build/data/';
  Promise.all([getJson(D + 'galleries.json'), getJson(D + 'categories.json')].concat(ONLY ? [] :
    [getJson(D + 'posts.json'), getJson(D + 'videos.json'), getJson(D + 'links.json'), getJson(LISI)]))
    .then(function (r) {
      return (ONLY ? Promise.resolve([]) : pageImages((r[1] || {}).pages)).then(function (p) { r.push(p); return r; });
    })
    .then(function (r) {
      var g = r[0], c = r[1];
      if (!g || !c) throw 0;
      var all = [];
      function add(x) { if (x && x.src) { x.k = x.k || fileKey(x.src); x.i = all.length; all.push(x); } }
      function gallery(k) {
        ((g[k] || {}).items || []).forEach(function (it) { add({ src: it.src, alt: it.alt || it.title || '', t: dateOf(it.src) }); });
      }
      if (ONLY) gallery(ONLY);
      else {
        (c.caricatures || []).forEach(function (x) { if (!x.lock || x.lock.open) gallery(x.slug); });   // a password = not here
        (c.arts || []).forEach(function (x) { gallery(x.slug); });
        (c.inspirations || []).forEach(function (x) { gallery('insp-' + x.slug); });
        gallery('arts');
        (r[2] || []).forEach(function (p) { add({ src: p.image, alt: p.title, t: dateOf(p.image) || dateIso(p.date) }); });
        (r[3] || []).forEach(function (v) {
          add({ k: 'yt-' + v.id, src: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg', alt: v.title, t: dateIso(v.date), full: 1, zoom: v.short ? 1 : 0 });
        });
        (r[4] || []).forEach(function (l) { add({ src: l.image, alt: l.title, t: dateOf(l.id ? '-' + l.id : l.image), full: 1 }); });
        ((r[5] || {}).items || []).forEach(function (v) {
          add({ k: 'tg-' + v.post + '-' + v.k, src: v.thumb, alt: v.caption, t: dateIso(v.date), full: 1 });
        });
        (r[6] || []).forEach(add);
      }
      // Newest first; undated ones (the oldest) keep the order of their gallery
      all.sort(function (a, b) { return (b.t - a.t) || (a.i - b.i); });
      var seen = {};
      all = all.filter(function (x) { return seen[x.k] ? false : (seen[x.k] = 1); });
      if (!all.length) { if (!built) box.hidden = true; return; }
      use(all);
      try { localStorage.setItem(CACHE, JSON.stringify(all.slice(0, SAVED))); } catch (e) {}
    })
    .catch(function () { if (!built) box.hidden = true; });

  // Takes a list. If its beginning is the one already on screen, the strip goes on without
  // a jump, only longer; if something new came in, it starts again from the top.
  function use(l) {
    var s = l.slice(0, SAVED).map(function (x) { return x.k; }).join('|');
    list = l;
    if (built && s === sign) return;
    sign = s;
    build();
  }

  // Small screens get the ready-made 480 px thumbnail, bigger ones the full image
  function pick(x) {
    var w = stage.clientWidth * (window.devicePixelRatio || 1), src = x.src;
    if (x.full) return src;
    if (src.indexOf('/uploads/') === 0) return w <= 520 ? src.replace(/\.[a-z0-9]+$/i, '-thumb.jpg') : src;
    return src + (src.indexOf('?') < 0 ? '?w=' + (w <= 520 ? 600 : 1280) : '');
  }

  // One square: the next image of the list. A missing thumbnail is replaced by the full
  // image, a missing image by the one after it: never a hole in the strip.
  function cell(eager) {
    var d = document.createElement('div'), im = new Image(), x, tries = 0;
    d.style.cssText = 'overflow:hidden;aspect-ratio:1';
    im.decoding = 'async';
    im.draggable = false;
    if (eager) im.setAttribute('fetchpriority', 'high');
    function take() {
      x = list[next % list.length];
      next = (next + 1) % list.length;
      im.alt = x.alt || '';
      im.style.transform = x.zoom ? 'scale(1.78)' : '';   // Shorts: the black bars go out of the frame
      im.src = pick(x);
    }
    im.addEventListener('error', function () {
      if (im.getAttribute('src') !== x.src) { im.src = x.src; return; }
      if (++tries < 8) take();
    });
    take();
    d.appendChild(im);
    return d;
  }

  function build() {
    built = true;
    next = 0;
    pos = 0;
    strip = document.createElement('div');
    strip.className = 'latest-strip';
    for (var n = 0; n < POOL; n++) strip.appendChild(cell(n < 2));
    stage.innerHTML = '';
    stage.appendChild(strip);
    box.classList.add('ready');

    // Starts as soon as the first two images (the ones in view) are there
    var left = 2;
    function show() { if (shown) return; shown = true; box.classList.add('shown'); }
    function one() { if (--left <= 0) show(); }
    [].slice.call(strip.querySelectorAll('img'), 0, 2).forEach(function (im) {
      if (im.complete && im.naturalWidth) one(); else im.addEventListener('load', one, { once: true });
    });
    setTimeout(show, 1500);

    if (running || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    running = true;
    requestAnimationFrame(step);
  }

  // pos: how much of the first square has gone up, from 0 to 1. Once it is out of
  // the frame it is removed and a new one is added at the bottom.
  function step(t) {
    pos += (last && shown ? Math.min(t - last, 100) : 0) / 1000 / SPEED_S;
    last = t;
    if (pos >= 1) {
      pos -= 1;
      strip.removeChild(strip.firstChild);
      strip.appendChild(cell());
    }
    strip.style.transform = 'translate3d(0,' + (-pos * stage.clientWidth).toFixed(2) + 'px,0)';
    requestAnimationFrame(step);
  }
  }
})();
