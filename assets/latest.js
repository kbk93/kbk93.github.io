// Home page: the 20 latest images of the site, in a 16:9 frame, stacked one
// under the other and climbing slowly without ever stopping. Everything is in
// shades of green (an SVG duotone filter).
// Nothing in it can be clicked: no link, no button.
// The list is worked out in the visitor's browser from build/data/galleries.json,
// kept up to date by /admin/: new images show up by themselves. Inspirations
// (private, not by Karim) are left out. Nothing is stored, Claude is not involved.
(function () {
  var box = document.getElementById('latest');
  if (!box) return;

  var COUNT = 20, SPEED_S = 6;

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

  // Themes and collections added later from /admin/ are listed in categories.json
  function getJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  Promise.all([getJson('/build/data/galleries.json'), getJson('/build/data/categories.json').catch(function () { return null; })])
    .then(function (r) {
      var g = r[0], c = r[1] || {};
      (c.caricatures || []).forEach(function (x) { if (!GALLERIES[x.slug]) GALLERIES[x.slug] = ['cari', x.name, '/caricatures/' + x.slug + '/']; });
      (c.arts || []).forEach(function (x) { if (!GALLERIES[x.slug]) GALLERIES[x.slug] = ['arts', x.name, '/arts/' + x.slug + '/']; });
      var all = [];
      Object.keys(g || {}).forEach(function (k) {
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
      if (list.length) build(list);
      else box.hidden = true;
    })
    .catch(function () { box.hidden = true; });

  // Small screens get the ready-made 480 px thumbnail, bigger ones the full image
  function pick(src, w) {
    if (src.indexOf('/uploads/') === 0) return w <= 520 ? src.replace(/\.[a-z0-9]+$/i, '-thumb.jpg') : src;
    return src + (src.indexOf('?') < 0 ? '?w=' + (w <= 520 ? 600 : 1280) : '');
  }

  // The images sit one under the other, full width, and the strip never stops
  // climbing; the list is written twice so the loop has no seam.
  function build(list) {
    var stage = box.querySelector('.latest-stage');
    var need = stage.clientWidth * (window.devicePixelRatio || 1);
    var strip = document.createElement('div');
    strip.className = 'latest-strip';
    var html = list.map(function (x) {
      return '<img src="' + esc(pick(x.it.src, need)) + '" alt="' + esc(x.it.alt || x.it.title || '') + '" decoding="async" draggable="false">';
    }).join('');
    strip.innerHTML = html + html.replace(/<img /g, '<img aria-hidden="true" ');
    stage.innerHTML = '';
    stage.appendChild(strip);
    box.classList.add('ready');

    // Nothing is shown (no dark box) until the images are actually there:
    // the strip fades in once they have all loaded (or after 6 s at most).
    var imgs = strip.querySelectorAll('img'), left = imgs.length, shown = false;
    function show() { if (shown) return; shown = true; box.classList.add('shown'); }
    function one() { if (--left <= 0) show(); }
    for (var k = 0; k < imgs.length; k++) {
      if (imgs[k].complete) one();
      else { imgs[k].addEventListener('load', one); imgs[k].addEventListener('error', one); }
    }
    setTimeout(show, 6000);

    var y = 0, last = 0;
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
})();
