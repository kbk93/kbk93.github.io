// Home page: the 20 latest images of the site, one after another in a 16:9 frame.
// Each image stays 2 seconds, then fades into the next. Everything is in shades
// of green (an SVG duotone filter) and fills the whole frame.
// Nothing in it can be clicked: no link, no button.
// The list is worked out in the visitor's browser from build/data/galleries.json,
// kept up to date by /admin/: new images show up by themselves. Inspirations
// (private, not by Karim) are left out. Nothing is stored, Claude is not involved.
(function () {
  var box = document.getElementById('latest');
  if (!box) return;

  var COUNT = 20, STAY = 2000;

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
    miscarts: ['arts', 'Miscarts', '/arts/miscarts/'],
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

  fetch('/build/data/galleries.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (g) {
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

  function big(src) {
    return src.indexOf('/uploads/') === 0 ? src : src + (src.indexOf('?') < 0 ? '?w=1280' : '');
  }

  function build(list) {
    var stage = box.querySelector('.latest-stage');
    var bars = box.querySelector('.latest-bars');
    stage.innerHTML = '';
    bars.innerHTML = '';
    var slides = list.map(function (x, n) {
      var it = x.it, w = x.where;
      var where = W[w[0]] + (w[1] ? ' · ' + w[1] : '');
      var a = document.createElement('div');
      a.className = 'latest-slide';
      a.setAttribute('aria-hidden', n ? 'true' : 'false');
      a.innerHTML =
        '<span class="latest-bg" data-src="' + esc(big(it.src)) + '"></span>' +
        '<img alt="' + esc(it.alt || it.title || '') + '" decoding="async">' +
        '<span class="latest-cap"><span class="latest-where notranslate" translate="no">' + esc(where) + '</span>' +
        (it.title ? '<span class="latest-title">' + esc(it.title) + '</span>' : '') + '</span>';
      stage.appendChild(a);
      var b = document.createElement('span');
      b.className = 'latest-bar';
      b.innerHTML = '<i></i>';
      bars.appendChild(b);
      return a;
    });
    var dots = bars.children;
    var count = box.querySelector('.latest-count');
    var current = -1, timer = null;

    function load(n) {
      var s = slides[(n + slides.length) % slides.length];
      var img = s.querySelector('img'), bg = s.querySelector('.latest-bg');
      if (!img.getAttribute('src')) {
        img.src = bg.getAttribute('data-src');
        bg.style.backgroundImage = 'url("' + bg.getAttribute('data-src') + '")';
      }
    }
    function go(n) {
      n = (n + slides.length) % slides.length;
      load(n); load(n + 1);
      slides.forEach(function (s, i) {
        var on = i === n;
        s.classList.toggle('on', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        dots[i].classList.toggle('done', i < n);
        dots[i].classList.remove('run');
      });
      void dots[n].offsetWidth;          // restart the progress animation
      dots[n].classList.add('run');
      current = n;
      count.textContent = (n + 1) + ' / ' + slides.length;
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      var stop = document.hidden;
      box.classList.toggle('paused', stop);
      if (!stop) timer = setTimeout(function () { go(current + 1); }, STAY);
    }

    document.addEventListener('visibilitychange', function () { go(current); });

    box.classList.add('ready');
    go(0);
  }
})();
