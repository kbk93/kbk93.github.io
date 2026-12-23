// Home page: the 20 latest images of the site, in a 16:9 frame, stacked one
// under the other and climbing slowly without ever stopping. Everything is in
// shades of green (an SVG duotone filter).
// Nothing in it can be clicked: no link, no button.
// The list is worked out in the visitor's browser from build/data/galleries.json,
// kept up to date by /admin/: new images show up by themselves. Inspirations
// (private, not by Karim), private caricature themes and the themes in SKIP
// (Junk) are left out.
// Nothing is stored, Claude is not involved.
// On a private theme's page (data-gallery="<slug>"), the same strip shows that
// theme's caricatures only, all of them, once the page has been unlocked.
(function () {
  var box = document.getElementById('latest');
  if (!box) return;
  if (document.documentElement.classList.contains('cat-locked')) {
    document.addEventListener('kbk-unlocked', start, { once: true });
  } else start();

  function start() {
  var ONLY = box.getAttribute('data-gallery') || '';
  var COUNT = ONLY ? 1000 : 20, SPEED_S = 6, CACHE = ONLY ? 'kbk-latest-' + ONLY : 'kbk-latest-home2';
  var SKIP = { junk: 1 };   // public themes that never show in the home page strip
  try { localStorage.removeItem('kbk-latest'); } catch (e) {}   // old saved list, could hold Junk images
  var y = 0, last = 0, running = false, shown = false, strip = null;

  var GALLERIES = {
    palestine: ['arts', 'Palestine', '/arts/palestine/'],
    orient: ['arts', 'Orient & miniatures', '/arts/orient/'],
    patterns: ['arts', 'Patterns & tiles', '/arts/patterns/'],
    mediterranean: ['arts', 'Mediterranean', '/arts/mediterranean/'],
    cubism: ['arts', 'Cubism', '/arts/cubism/'],
    dada: ['arts', 'Dada & pop', '/arts/dada/'],
    posters: ['arts', 'Retro posters', '/arts/posters/'],
    classics: ['arts', 'Classics revisited', '/arts/classics/'],
    abstract: ['arts', 'Abstract', '/arts/abstract/'],
    sketches: ['arts', 'Sketches', '/arts/sketches/'],
    miscarts: ['arts', 'Miscellaneous', '/arts/miscarts/'],
    arts: ['arts', '', '/arts/'],
    architecture: ['cari', 'Architecture', '/caricatures/architecture/'],
    politics: ['cari', 'Politics', '/caricatures/politics/'],
    funny: ['cari', 'Funny', '/caricatures/funny/'],
    misc: ['cari', 'Misc', '/caricatures/misc/'],
    social: ['cari', 'Social', '/caricatures/social/'],
    it: ['cari', 'IT', '/caricatures/it/'],
    work: ['cari', 'Work', '/caricatures/work/'],
    huh: ['cari', 'Huh!', '/caricatures/huh/'],
    junk: ['cari', 'Junk', '/caricatures/junk/']
  };
  var WORDS = {
    en: { arts: 'Arts', cari: 'Caricatures', },
    fr: { arts: 'Arts', cari: 'Caricatures', },
    ar: { arts: 'فنون', cari: 'كاريكاتير', }
  };
  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (WORDS[v]) return v; } catch (e) {}
    return 'en';
  }
  var W = WORDS[lang()];

  // Images added from /admin/ carry their date in the file name: name-YYYYMMDD-HHMMSS
  function dateOf(src) {
    var m = /-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(src || '');
    return m ? +(m[1] + m[2] + m[3] + m[4] + m[5] + m[6]) : 0;
  }
  function fileKey(src) {
    return (src.split('/').pop() || '').split('?')[0].replace(/\.[a-z0-9]+$/i, '');
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // Saved list from the last visit: the strip starts right away, no waiting
  var built = false, builtKey = '';
  try {
    var saved = JSON.parse(localStorage.getItem(CACHE) || 'null');
    if (saved && saved.length) build(saved);
  } catch (e) {}

  // Themes and collections added later from /admin/ are listed in categories.json
  function getJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  Promise.all([getJson('/build/data/galleries.json'), getJson('/build/data/categories.json').catch(function () { return null; })])
    .then(function (r) {
      var g = r[0], c = r[1] || {};
      (c.caricatures || []).forEach(function (x) {
        if (x.lock) { if (ONLY !== x.slug) delete GALLERIES[x.slug]; else GALLERIES[x.slug] = ['cari', x.name, '/caricatures/' + x.slug + '/']; return; }   // private theme: only on its own page
        if (!GALLERIES[x.slug]) GALLERIES[x.slug] = ['cari', x.name, '/caricatures/' + x.slug + '/'];
      });
      (c.arts || []).forEach(function (x) { if (!GALLERIES[x.slug]) GALLERIES[x.slug] = ['arts', x.name, '/arts/' + x.slug + '/']; });
      var all = [];
      Object.keys(g || {}).forEach(function (k) {
        if (ONLY ? k !== ONLY : SKIP[k]) return;
        var where = GALLERIES[k];
        if (!where || !g[k] || !g[k].items) return;   // insp-* and unknown galleries left out
        g[k].items.forEach(function (it, i) {
          // Dated images first (newest), then the older ones in gallery order
          all.push({ t: dateOf(it.src), i: i, it: it, where: where });
        });
      });
      all.sort(function (a, b) { return (b.t - a.t) || (a.i - b.i); });
      var seen = {}, list = [];
      all.forEach(function (x) {
        var key = fileKey(x.it.src);
        if (list.length < COUNT && !seen[key]) { seen[key] = 1; list.push(x); }
      });
      var light = list.map(function (x) { return { it: { src: x.it.src, alt: x.it.alt || x.it.title || '' } }; });
      try { localStorage.setItem(CACHE, JSON.stringify(light)); } catch (e) {}
      if (built) {
        // Already running from the saved list: swap only if something new came in
        if (JSON.stringify(light.map(function (x) { return x.it.src; })) !== builtKey) build(list, true);
      } else if (list.length) build(list);
      else box.hidden = true;
    })
    .catch(function () { if (!built) box.hidden = true; });

  // Small screens get the ready-made 480 px thumbnail, bigger ones the full image
  function pick(src, w) {
    if (src.indexOf('/uploads/') === 0) return w <= 520 ? src.replace(/\.[a-z0-9]+$/i, '-thumb.jpg') : src;
    return src + (src.indexOf('?') < 0 ? '?w=' + (w <= 520 ? 600 : 1280) : '');
  }

  // The images sit one under the other, full width, and the strip never stops
  // climbing; the list is written twice so the loop has no seam.
  function build(list, swap) {
    built = true;
    builtKey = JSON.stringify(list.map(function (x) { return x.it.src; }));
    var stage = box.querySelector('.latest-stage');
    var need = stage.clientWidth * (window.devicePixelRatio || 1);
    strip = document.createElement('div');
    strip.className = 'latest-strip';
    var html = list.map(function (x, n) {
      return '<img src="' + esc(pick(x.it.src, need)) + '" alt="' + esc(x.it.alt || x.it.title || '') + '"' + (n < 2 ? ' fetchpriority="high"' : '') + ' decoding="async" draggable="false">';
    }).join('');
    strip.innerHTML = html + html.replace(/<img /g, '<img aria-hidden="true" ');
    stage.innerHTML = '';
    stage.appendChild(strip);
    box.classList.add('ready');

    // Starts as soon as the first two images (the ones in view) are there;
    // the others keep loading while the strip is already moving.
    var imgs = strip.querySelectorAll('img'), left = Math.min(2, imgs.length);
    if (swap) y = 0;
    function show() { if (shown) return; shown = true; box.classList.add('shown'); }
    function one() { if (--left <= 0) show(); }
    for (var k = 0; k < Math.min(2, imgs.length); k++) {
      if (imgs[k].complete) one();
      else { imgs[k].addEventListener('load', one); imgs[k].addEventListener('error', one); }
    }
    setTimeout(show, 1500);

    if (running) return;
    running = true;
    function step(t) {
      var dt = (last && shown) ? Math.min(t - last, 100) : 0;
      last = t;
      var half = strip.scrollHeight / 2;
      var speed = stage.clientWidth / SPEED_S;     // one square image every SPEED_S seconds
      y += speed * dt / 1000;
      if (half && y >= half) y -= half;
      strip.style.transform = 'translate3d(0,' + (-y).toFixed(2) + 'px,0)';
      requestAnimationFrame(step);
    }
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) requestAnimationFrame(step);
  }
  }
})();
